# Plan: merging characters

Written 2026-12-25. Status: both sitting poses are built and shown, waiting for the user's verdict. The work is on the branch `merging-characters` and not on the live site. Ask before merging it into `main`.

## Done
- `split` in `js/maths.js`: two half bodies that share one skin (MATHS.md, "One body, two characters"). Test in `tests/rig.cjs`.
- `tools/examples/merge.mjs`: Thin cat and Dalmatian side by side, one body, two heads, two tails, straight clean line. 64 bones, 405,348 triangles, 6 standing poses and 2 sitting ones. Make it with `node tools/examples/merge.mjs`. It isn't in the Examples gallery yet.
- `tools/squish/`: the film of them melting together, the 1st, 3rd and 10th time. It ends in pattern F.

## Thin cat and Medium sized cat (asked for by the user, 2026-12-25)
Built the same day, waiting for the user's verdict. `node tools/examples/merge.mjs out.json two-cats`: 64 bones, about 426,000 triangles, 8 poses (Standing, Mouth open, Cheek to cheek, Look apart, Bow, Lean and twist, and both sitting poses). On the cat and dog page he is the second choice at the top, in both scenes: `tools/catdog/README.md`. The recipe needs `slope` in `split` (js/maths.js), which is on this branch only: `main` has `split` without it, and would cut into Medium's chin.
- Claude's choices, not confirmed: Thin on the viewer's left; both keep their own body and hunch (the dog borrowed the cat's trunk, Medium doesn't); Medium's mouth stays shut, because his model has no opening mouth; two tails.
- Hands: `tools/examples/merge-hands-cats.json`, made with `HANDS=merge-hands-cats.json` in front of `rest-hands.mjs`.
- **Bug found here that the cat and dog still has:** close to the middle the shared spine holds on to the cat's shin and heel, so in "Sit, legs out" a pointed cone sticks out under his heel. The two cats use `loose` in `sideBySide` for it. The same setting fixes the cat and dog, but then the page has to be built again for them.

## Live since 2026-12-26: arm 4 and real other halves
The user said to put it live, with arm 4 as the live arm. Arms 1 to 3 stay in their own branches (`arm-swing-lift`, 3ba2501, `arm-swing-draft`): don't delete them.
- The second dog or cat is his real other half (all four halves are built), with his own spots, marks and hair on body and head. The second dog's spots are version 2, the user's pick. See "How it works" in `tools/catdog/README.md`.
- The page's models are now `*-right.json` and `*-left.json` beside `*-busts.json`; the old `*-halves.json` are gone.

## Arms and thigh, 2026-12-26: DONE and live
**To any agent working on the arm warp: it is already fixed, please don't build it again.** The user said to push this one, 2026-12-26. The code is in 3ba2501 on this branch.
- **The arm warp on the Slide scene (reported by the user) is fixed**, for both pairs: the whole arm swings on its joints, see "The arms" in `tools/catdog/page.html`. The swing keeps time with the leg, so the hand holds the leg that is there. Around 25% in "Sit, knees out", while the ankle itself changes, hand and ankle still cross for a moment.
- **The dog's thigh** in "Sit, legs out": the fold underneath is gone (`thigh` in `CATDOG`'s `loose`).

## Cat centaur (the taur)
Built 2026-12-25, waiting for the user's verdict: `node tools/examples/cat-centaur.mjs out.json`. Chonk cat on all fours, Thin cat from the waist up, one skin, a clean colour line round the waist. Chonk cat's half has a slimmer chest and narrower shoulders, but his front legs and paws keep their size (both asked for by the user, 2026-12-25): `SLIM` in the script sets how much. 62 bones, about 363,000 triangles, poses Standing, Snarl, Prowl, Sitting, Rearing up and Look back. One tail, Chonk cat's. It needs nothing new in the app, so the recipe opens in the live one. Live in Examples since 2026-12-25 as Cat centaur v1 (first build), v2 (whole front smaller) and v3 (slim chest and shoulders, first legs), for the user to compare; the pick is open. Not tried on an iPhone.

## Medium sized cat + Dalmatian
In Examples on the live site since 2026-12-25 (the user asked for it), as `examples/medium-dalmatian.json` on `main`. Built the same day: `node tools/examples/merge-medium-dog.mjs out.json`. Same idea as Thin cat + Dalmatian (side by side, clean straight line, two tails, the dog has the cat's chest, belly and hips in his own spotted skin), with the same eight poses. 58 bones, 432,388 triangles. Medium sized cat + Thin cat is being done by another agent.
- The pieces come from `merge.mjs`; where the joints go and the numbers in the poses are in `merge-medium-dog.mjs`. The cat's bones are called "Cat ...", so the pose and hand tools work on both pairs.
- `face` in `half` moves a head that sits between the shoulders in one piece. Without it his eyes shut and his face was pulled out of shape.
- The inner side of his neck is new skin, so `fillFur` grows locks there.
- Hands: `HANDS=merge-medium-dog-hands.json POLISH=1 WRIST=85 node tools/examples/rest-hands.mjs recipe.json "Sit, legs out"`.
- In "Sit, knees out" the dog's ear rests on the tips of the cat's hair.
- The dog's side of the chest is 28% shallower and 10% narrower than the cat's (the user agreed it was too big, 2026-12-25): `SLIM`. Belly and hips stay the cat's.
- He has no jaw bone: the Medium sized cat has only a shut mouth so far.
- Found on the way: shutting the dog's mouth dented his chest, in Thin cat + Dalmatian too, because the skin was laid onto his old chest. Fixed in `catTrunk`. The cat and dog page on the site was made before the fix.

## Patterns where they meet
- **A**: a clean straight line.
- **F**: clay fingers, a fade with its own slider, spots shrinking into the cat, fur thinning out into the dog.

The user keeps both.

## Left to do, in the user's order
1. ~~The A variant.~~ Done 2026-12-25: `PATTERN=A` in `tools/squish/film.mjs`. The user prefers the realistic horse's squash and stretch to the clay motion: `STYLE=spring` (see `tools/squish/README.md`), filmed with A, waiting for the verdict.
2. ~~Sitting poses for the merged pair.~~ Done 2026-12-25, both in `tools/examples/merge.mjs`, written as bone directions with `tools/examples/aim.mjs`:
   - **Pose A**, "Sit, legs out": like the Dalmatian dog's own.
   - **Pose B**, "Sit, knees out": the user's drawing. Knees out, ankles together in front with the soles showing, a hand on each ankle, cheeks together with the tops of the heads tilted **apart**, the cat's tail curling up beside him.
   - **The dog's inner ear lies over the cat's head in B** (asked for by the user, 2026-12-25). The pair's dog ears bend in the middle for it, using the ear tip bone they already had, and the cat's ear there is laid back underneath. The turns are `EARS` in `sitKneesOut`.
   - **Collapsing skin under B, fixed** (reported by the user from their iPhone, 2026-12-25). The dog's thigh was turned 179° at the hip; near 180° the blended skin shrinks to a point, and no shape on top can undo that. Each leg now has a thigh bone that shares the turn (`thigh`, `share`), and the knees are lower and further out, as in the drawing. The cat's ring and pinky tip bones, which moved no skin, made room (still 64). Always look at a new pose **from underneath** too, and keep each joint's turn under about 120°. The all-fours pose will need the same care.
   - **The hands hold the legs** (asked for by the user, 2026-12-25, after claws and paws went through them): thighs in A, ankles in B. The turns are in `tools/examples/merge-hands.json`, worked out by `tools/examples/rest-hands.mjs`. After changing a sitting pose, make the recipe, run it with `POLISH=1`, make the recipe again, and look at the hands up close.
   - Found on the way: the skin of a tail hanging beside the line followed the shared spine and stretched like a fan. `split` now takes `free` (MATHS.md).
3. The all-fours pose, then a head at each end, the frog and the macaw. The taur is built: see below.

## For another agent
**Face rigging and expressive faces for all characters.** The film fakes these, so it shows what is wanted:
- ears that fling out, droop and lie back; eyelids (narrow, shut, wide); eyebrows (dog); jaw, already a joint on the open-mouth models;
- faces the film needed: shock, straining, being dragged, side-eye, relief, calm.
- Bones: the merged pair already uses all 64 of the limit of 64 (the dog got knuckles and a thumb for gripping), so faces there need sliders (shapes) or a higher `MAX_JOINTS` (in `js/maths.js` and `js/rig.js`).

## Later
- In the app: a Merge slider. Today's sliders move points in straight lines and can't melt two bodies, so it needs stored in-between shapes or live melting. Test on the iPhone first.
- Arms and legs in the film.
- Both on all fours; a head at each end; taur (Chonk cat below, Thin cat above); then frog and macaw. Not the dolphin (glass container).

## One page (the user, 2026-12-25)
The merging page and the twin slider are now one page on the site, https://liangforstudy.github.io/3D-Editor/cat-dog/, with one hard-to-soft slider (A to F) for both scenes: `tools/catdog/README.md`. The Merge scene stays busts (the user). The dog has the cat's chest, belly and hips everywhere: the posed pair, the twins and the busts. The user wants the Medium sized cat as the second cat later.
