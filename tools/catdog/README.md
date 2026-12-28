# The cat and dog page

**The one place for the merged characters: Thin cat with the Dalmatian, or with the Medium sized cat** (the Who tab). (the user, 2026-12-25: "it looks like this cat dog is now in 3 different places"). On the user's site: liangforstudy.github.io/3D-Editor/cat-dog/, the folder `cat-dog/` on `main`. It replaced `/merging/` and `/twins/`, whose addresses now lead there. Not part of the app.

- **Slide:** the whole creature, Standing or in either sitting pose. **Move the line** towards the dog or the cat and a twin of him comes out.
- **Bust** (was called Merge): the busts on the board, 1st / 3rd / 10th time, with the keyframed squash and stretch and skin waves. **The user wants this scene kept as busts; only the model in it was updated.** Its controls are `merge.js`, the scene is `tools/squish/film.mjs` with `gpu.mjs`.
- **Full body** (2026-12-28, cat and dog only): both whole characters step together, tug, merge and pull apart. See `full/README.md`. Same buttons as Bust, with settings of its own.
- **Divide, hard to soft** (the user: one slider for both scenes): 0 is pattern A, the clean straight line. 100 is pattern F: clay fingers, a fade, the dog's spots shrinking into the cat, his tufts thinning out over the dog in the colour of the skin they grow from. Heads and necks stay unmixed. All in `soft.mjs`.

```
export NODE_OPTIONS=--max-old-space-size=5500
# for each pair; put `export PAIR=two-cats` first for the two cats (out/twocats, out/squish-cats)
node tools/catdog/prep.mjs          # all four halves in all poses -> out/catdog/CatR.json, CatL.json, DogL.json, DogR.json
node tools/catdog/slide.mjs         # partners, packed small   -> out/catdog/slide-R.json, slide-L.json
node tools/squish/prep.mjs 1.5      # the busts                -> out/squish/data.json
node tools/squish/grid.mjs          #                          -> out/squish/grid.json
node tools/catdog/full/prep.mjs     # the whole bodies, cat and dog only -> out/full/cat-dog.json
node tools/catdog/fold/skin.mjs     # bones and weights, for the fold (slow) -> out/catdog/skin-*.json, .bin
node tools/catdog/fold/move.mjs     # the fold itself (quick)  -> out/catdog/fold.json
# then once
node tools/catdog/page.mjs          # -> out/page/: index.html, and the .json files of models for each pair
```
Then copy everything in `out/page/` to `cat-dog/` on `main`. The page downloads only the pair that is picked. `#cats`, `#dog`, `#cats-merge`, `#dog-merge` and `#dog-full` at the end of the address open a pair and a scene.

## The fold: legs out to knees out, and back
(the user, 2026-12-28) In Slide, tapping **Sit, knees out** while they sit with their legs out folds the legs, and the other way round. Tapped again half-way, they go back the way they came. Two dogs, cat and dog, two cats, both pairs, and every place of the line in between.
- **One hand goes to the floor (the user, 2026-12-28: "Legs + hand down").** He leans over and props himself on it beside the hip, the legs move, then the hand comes back to the leg. His left or his right: **Hand down** has Left, Right and Take turns. The dog's arms are short, so he stands on his fingers and that pair leans further (`SIDE`).
- **The player (the user, 2026-12-28)**: Fold legs, Stretch out, Both ways, Play, Slow, Loop and a scrubber, `the player` in `page.html`. New animations (idle, grooming) go in its list `CLIPS`. The line and the divide work while it plays or is paused. The Sit buttons use it too. The old Play button, which moves the line by itself, is now called Sweep.
- `fold/move.mjs` is the move; its first lines say what happens when. Times are in `CLOCK`, seconds. The file has four: fold and unfold with the left hand down, then with the right. `TELL=1` prints how far each bone turns in one frame; above about 30 degrees it looks like a snap. If the file's layout changes, raise `?v=` in `unzip` in `page.html`, or phones mix a new page with an old file.
- The other hand goes from the thigh to the ankle and in with it. The dog's arms are short: that hand slides down the shin and takes the ankle once it is near.
- The dog's inner ear is lifted over the cat's head (`EAR`), or it goes through it.
- The page plays it on real bones (`the fold` in `page.html`), as a straight way between the two poses would shrink the legs. Its models come in a file of their own after the page is ready. Once it is there, sitting still also uses the bones.
- 15 of the 16 attributes a phone allows are in use in that shader.
- Look at it: `fold/stills.mjs` (moments side by side, `PARTS=1` colours the body parts), `fold/film.mjs` (a video), `fold/strain.mjs` (how badly the hip's skin is squeezed). Test it: `fold/check.mjs`.
- Standing to sitting still just changes.

## The opening
(the user, 2026-12-28: "Splash screen -> shows you 2 turntables -> you select which character -> then you press the merge button!") `index.html` is the opening (`open/open.html`), `app.html` the page described in the rest of this file.
- **Splash:** "Merge viewer" (the user's title), flat and minimal, not a rendered picture (the user). The cat pops in, then the dog, then heads and torsos slowly merge into one body with a straight split: `open/splash.js`, moving SVG, times in its first lines. `SPLASH.at(seconds)` shows a moment. It lasts only as long as the loading: as soon as the characters are there it fades into the turntables, however far the drawing is, with no tap (the user, 2026-12-28; before that it waited for a tap, then for the end of the drawing). The merged page is loaded only after the splash, so the drawing runs smoothly.
- **Turntables:** each spins by itself. Any of the three on either side; `PAIRS` in `open.html` says who can merge, the rest says "Not ready yet". `film: true` means there is a full body merge. **Thin + Medium have none yet: they skip straight to the merged page (the user). No busts in the opening (the user).** With the two on swapped sides they walk round each other first.
- **Counting (the user: yes):** the page counts merges in the browser: 1 plays the 1st time, 2 to 9 the 3rd, from 10 on the 10th. Start over sets it back.
- **After the merge (the user, 2026-12-28):** the 1st time, confetti bursts from the bottom left and right corners (the user, later that day; first it came from behind them), with "CONGRATULATIONS!" and "A purfect pair!" underneath (`party` in `page.html`, `confetti` in `full/scene.js`; about 4 seconds, Skip ends it). Later times go straight on. Then the menus fly in while the camera glides to the merged page's own view: `land` in `page.html`, `aim` in `full/scene.js`. Its light, colours, floor and arms change on the way (`THERE`, `POSE.stand`), so the last picture of the one is the first of the other. If `HOMES[0]`, the lights or the floor of Slide change, change `aim` too. **Pull apart** goes the same way back.
- **Pulled apart, they stay on the side they are on (the user, 2026-12-28).** With the two on swapped sides they still walk round each other before the merge, but not back again: the choice on the turntables follows them (`apart` in `open.html`).
- Pictures of all that, moment by moment: `node tools/catdog/open/party.mjs folder [width] [height] [swap]`.
- `open/bake.mjs` saves the three characters (`turntable-*.json`), Thin and the Dalmatian exactly as in the merge's first moment, so the change from one to the other can't be seen. Run it again after `full/prep.mjs` or a change of the first moment in `full/scene.js`. The light and the camera in `open.html` must stay the same as in `full/scene.js`.
- **Merge pressed before the models are there (the user):** the two turn to face you, and the note in the corner says so.
- **Loading without stutter (the user, 2026-12-28, GTX 1050: the turntables lagged while the models loaded, and when switching characters):** `open/heavy.js` downloads and unpacks everything in a worker, so nothing blocks the page; without a worker it does the same on the spot. `WARM` there gives the graphics card its programs in the background and its models one by one, a frame apart. Keep heavy work out of the pages: add it to `heavy.js`. Measured with drawing switched off: 3.0 s of stalls, the longest 0.67 s, became 0.3 s, the longest 0.07 s.
- **Memory (the user asked about browsers with 512 to 750 MB, 2026-12-28):** measured in Chromium, without the graphics card's part: about 465 MB at most while loading (before: 745), then 230 to 380 MB. Switching pairs back and forth used to add some 300 MB each round; `FLOW.bye` and `LETGO` now let go of everything. In workers use plain loops, not `Float32Array.from(list, f)`, which needs ten times the room.
- **Light mode (the user's idea):** off, both merged pages and all three characters stay loaded, so switching needs no internet. On, only what is on the turntables stays. It switches itself on after a crash (a mark in `sessionStorage` that only a normal goodbye removes) or when the graphics card drops the picture. `light`, `tidy`, `drop` in `open.html`.
- **The same character twice** goes straight to the merged page with the line at that end (the user): `mix` in `PAIRS`.
- **Pull apart gives what the line says (the user, 2026-12-28):** 50% or more of one character gives that one twice, anything in between one of each, whoever merged. `outcome` in `open.html` works it out from the pair's name in `PAIRS`, so new pairs need nothing extra, as long as 100 on the line is the first name and -100 the second. Twice the same has no film, so the turntables just come back.
- **Changing characters is a swipe (the user, 2026-12-28; not shrinking and growing):** `swipe` in `open.html`. All three characters are handed to the graphics card in advance (`early`).
- `app.html?flow` in a frame is the page inside the opening: no scene buttons, no Who. `FLOW` at the end of `page.html` is what the opening calls. One pair is loaded at a time, while they are being chosen.
- `app.html` by itself is still the whole page with Slide, Bust, Full body and Who, for work and tests. Old addresses with `-merge` or `-full` go there.
- Test: `node tools/catdog/open/check.mjs`.

## The controls: where new things go
(the user, 2026-12-28: "the ui will get more cluttered the more we add stuff on it, can you tidy it up") Laid out like the spirit paws page, the same in all three scenes. The player (scrubber, Play, Slow, Loop) is always there. Everything else sits in one of the tabs:
- **Moves:** poses and animations. A new animation is one more button in the Move row, three to a line; its own options get a row with a short name in front, like Hand.
- **Mix:** a dropdown for each end of the slider (the user, 2026-12-28), how much of each, Sweep, and the divide. `needs` in `page.html` says which two can be mixed; the rest says "Coming soon". The slider goes towards the character you want; Thin stays on the creature's left whichever end he is picked for. Another pair is loaded by the opening (`choose` in `open.html`), with a small "Working in the background…" in the corner of the scene, and takes over in the same tab and pose. Test: `node tools/catdog/mix-check.mjs`.
- **Tune:** numbers most people never touch (squash, waves, keyframes, Undo, Copy settings). Slide has nothing to tune yet, so the tab is hidden there.
- **Who:** the characters. The slots A and B go here.

**From the user's own recipes, asked for 2026-12-28:** slider rows as in Mixmo (name, value, ↺ at the far right, faded at its default; the slider alone below). The divider above the controls (`#split`, `the divider` in `page.html`) moves along to the open scene like the tabs and is remembered. Every resize draws at once, or the picture flickers. `open/touch.js`, in both pages: no double-tap zoom, and the iPhone's tick on buttons. Not on buttons in an area that scrolls (the open tab's page): there the switch would stop the scrolling. Test: `node tools/catdog/touch-check.mjs`. The tick, the zoom and the flicker themselves can only be felt and seen on a real iPhone.

Please add to a tab instead of adding a row above them. All tabs have the same height, so the picture doesn't jump. Tapping the open tab tucks the controls away. What has the class `shared` (the tabs, Divide, Who) is one element that moves along to the open scene. Test: `node tools/catdog/tabs-check.mjs`.

## How it works
- **The dog has the cat's chest, belly and hips** (the user, 2026-12-25), with his own white, spotted, smooth skin and his own head, arm, leg and tail: `catTrunk` in `tools/examples/merge.mjs`, used by the posed pair, the twins and the busts.
- **Width:** as wide as one character at the hips, flowing out to the shoulders (`TAPER` in `merge.mjs`). The busts stand straight when apart and take that shape as they merge (`slim` in `film.mjs`).
- **Halves:** `prep.mjs` builds each character as a pair with himself, right half (R, the viewer's left) and left half (L). **The twin is his real other half, not a flipped copy (the user, 2026-12-26)**: own spots, hair and head, only the pose is mirrored. Right goes with right and left with left, so every point still has a partner. In `match.mjs` and `slide.mjs` the R halves are mirrored to be matched, and the page mirrors them back.
- **Spots at the middle:** `after` in `half` (`merge.mjs`). Each half is moved outwards a little, so a spot near the middle came out twice. The second half now draws it where the first one has it, and the first one looks the same as before.
- **The second dog's head, neck, ears and tail have random spots of their own (the user, 2026-12-26: "they are exact duplicates")**: each of those is a whole one on both dogs, so both had the same spots. `tools/examples/second-dog-spots.mjs`, in the first dog's sizes and number. `SPOTS=7 ONLY=DogR node tools/catdog/prep.mjs`, then `slide.mjs` and `page.mjs`, gives other ones; the standard is `SEED` in `merge.mjs`.
- **The second Thin's and second Medium's heads are their own too (the user, 2026-12-26)**: `tools/examples/second-cats.mjs`. Thin: mask further down the left cheek, orange cutting into it on the right, half the brow mark, other brown patches on the neck. Medium: short forelock, ruffled hair on top, other forehead and cheek stripes.
- **Fur at the middle:** no lock crosses the line on a first half, as beside it is someone else. Next to himself that left a parting down the back (seen by the user, 2026-12-26), so a second half's fur runs `SEAM` past the line, above the hips (`close` in `sideBySide`).
- **Thin cat's left side has marks of his own (the user, 2026-12-26: "not symmetrical, for comparability")**: `tools/examples/thin-cat-sides.mjs`, from the shoulders down. Used only when his left half is built, so the merged pairs and his own entries in Examples don't have them.
- **Morph, not wipe:** `match.mjs` lays eyes, nose, ears, claws and the outline of the head on each other, so every point has a partner, about 3 mm off on average. `way.x` is the place along the sweep, the same for both. Near the line each point moves over to its partner, so at the line both are one shape, and each is drawn on its own side. Down an arm, a leg, a tail or an ear the line runs as a ring, root to tip.
- **Arms:** the two hold them differently, so the whole arm swings on shoulder, elbow, wrist and knuckles (`swing` in `page.html`), both characters' arms always in the same pose. Before, points went straight across and the arm was sheared near the line. Sitting, the cat and the dog hold the leg from different sides, so on the way the hand lifts over it: `lift` in `WHO`, metres for each pose. Too much of it puts Medium's hand into his belly.
- **Forearm and hand** share one wrist (`fitted`): each piece is laid exactly on both its joints, or the hand looks like a loose cuff. Each arm turns by its own numbers (`limb`).
- **Legs** (the user, 2026-12-26): in every pose the line runs from the hip down to the toe paws, after the body's line has crossed the hip, and **the toe paws and the fingertips are reached at the same moment** (the user; `HIP`, `TOES` in `slide.mjs`). They swing on hip, thigh, knee and ankle like the arms (`step`, `leg`). `when` in `WHO` sets when the arm and leg swing (start, length, and above 1 later in between), one for each pose, so that the hand holds the leg that is there. Look from underneath too: the short piece at the hip goes with the thigh, or the inside of the thigh crumples in "Sit, knees out".
- **Eyes and nose** also mix their colours. **Whiskers, fur, claws and glasses** sink into the skin and grow out of it.
- **Room for two heads:** `APART` in `prep.mjs`; the ear turns were found by `rest-ear.mjs`.
- **Busts:** the two bodies are now the same shape, so once merged both skins lie in the same place. The hidden one is tucked 5 mm under, or the spots flicker.
- **The two cats** (2026-12-25). Who is who is in `pairs.mjs`; in the code the one on the viewer's left is always Cat and the other one Dog. What this pair needs that the dog didn't:
  - Both keep their own bodies and their own hunch (`FITS` in `merge.mjs`). Medium's face hangs lower than his shoulders, so the cut slopes down in front (`slope`, MATHS.md), and the bones say what is head, not the height (`byBone`).
  - Merge scene: Medium is much broader, so Thin does most of the walking and they touch at the line (`odd`, `far` in `film.mjs`), and each body draws back to the line as they join (`cut`), or Medium's far shoulder would stick out of Thin's side.
  - Medium has no opening mouth, so only his head, ears and eyes act.
  - Soft divide: no spots, and no extra colour in the middle, which turned two oranges into neon.
- **Another pair:** a `fit` and a `half` in `merge.mjs`, an entry in `PAIRS` there and in `pairs.mjs`, the same half in `squish/bust.mjs`, and a line in `WHO` in `page.html`. Check that `marks` in `match.mjs` finds the eyes, nose, ears and claws.
- Rough spot: a few crumbs at the fork of the necks in the first few percent, seen only close up.
