# Plan: merging characters

Written 2026-12-25. Status: the user stopped here. The work is on the branch `merging-characters` and not on the live site. Ask before merging it into `main`.

## Done
- `split` in `js/maths.js`: two half bodies that share one skin (MATHS.md, "One body, two characters"). Test in `tests/rig.cjs`.
- `tools/examples/merge.mjs`: Hunched cat and Dalmatian side by side, one body, two heads, two tails, straight clean line. 62 bones, 405,348 triangles, 6 standing poses. Make it with `node tools/examples/merge.mjs`. It isn't in the Examples gallery yet.
- `tools/squish/`: the film of them melting together, the 1st, 3rd and 10th time. It ends in pattern F.

## Patterns where they meet
- **A**: a clean straight line.
- **F**: clay fingers, a fade with its own slider, spots shrinking into the cat, fur thinning out into the dog.

The user keeps both.

## Left to do, in the user's order
1. ~~The A variant.~~ Done 2026-12-25: `PATTERN=A` in `tools/squish/film.mjs`. The user prefers the realistic horse's squash and stretch to the clay motion: `STYLE=spring` (see `tools/squish/README.md`), filmed with A, waiting for the verdict.
2. **Sitting poses for the merged pair.**
   - **Pose A**: legs spread out, as in the Dalmatian dog's "Sit, legs out" (`tools/examples/dalmatian-dog.mjs`).
   - **Pose B**: the user's sitting reference picture: knees out to the sides, soles forward, hands together in front between the feet, heads cheek to cheek and tilted together. Use the pose only. The picture is in the user's chat, not in the repo.

## For another agent
**Face rigging and expressive faces for all characters.** The film fakes these, so it shows what is wanted:
- ears that fling out, droop and lie back; eyelids (narrow, shut, wide); eyebrows (dog); jaw, already a joint on the open-mouth models;
- faces the film needed: shock, straining, being dragged, side-eye, relief, calm.
- Bones: the merged pair already uses 62 of the limit of 64, so faces there need sliders (shapes) or a higher `MAX_JOINTS` (in `js/maths.js` and `js/rig.js`).

## Later
- In the app: a Merge slider. Today's sliders move points in straight lines and can't melt two bodies, so it needs stored in-between shapes or live melting. Test on the iPhone first.
- Arms and legs in the film.
- Both on all fours; a head at each end; taur (Firefighter cat below, Hunched cat above); then frog and macaw. Not the dolphin (glass container).
