# The cat and dog page

**The one place for the merged Thin cat and Dalmatian** (the user, 2026-12-25: "it looks like this cat dog is now in 3 different places"). On the user's site: liangforstudy.github.io/3D-Editor/cat-dog/, the folder `cat-dog/` on `main`. It replaced `/merging/` and `/twins/`, whose addresses now lead there. Not part of the app.

- **Slide:** the whole creature, Standing or in either sitting pose. **Move the line** towards the dog or the cat and a twin of him comes out.
- **Merge:** the busts on the board, 1st / 3rd / 10th time, with the keyframed squash and stretch and skin waves. **The user wants this scene kept as busts; only the model in it was updated.** Its controls are `merge.js`, the scene is `tools/squish/film.mjs` with `gpu.mjs`.
- **Divide, hard to soft** (the user: one slider for both scenes): 0 is pattern A, the clean straight line. 100 is pattern F: clay fingers, a fade, the dog's spots shrinking into the cat, his tufts thinning out over the dog in the colour of the skin they grow from. Heads and necks stay unmixed. All in `soft.mjs`.

```
export NODE_OPTIONS=--max-old-space-size=5500
node tools/catdog/prep.mjs          # both halves in all poses -> out/catdog/Cat.json, Dog.json
node tools/catdog/slide.mjs         # partners, packed small   -> out/catdog/slide.json
node tools/squish/prep.mjs 1.5      # the busts                -> out/squish/data.json
node tools/squish/grid.mjs          #                          -> out/squish/grid.json
node tools/catdog/page.mjs          # everything in one file   -> out/catdog/index.html
```
Then copy `out/catdog/index.html` to `cat-dog/index.html` on `main`.

## How it works
- **The dog has the cat's chest, belly and hips** (the user, 2026-12-25), with his own white, spotted, smooth skin and his own head, arm, leg and tail: `catTrunk` in `tools/examples/merge.mjs`, used by the posed pair, the twins and the busts.
- **Width:** as wide as one character at the hips, flowing out to the shoulders (`TAPER` in `merge.mjs`). The busts stand straight when apart and take that shape as they merge (`slim` in `film.mjs`).
- **Halves:** `prep.mjs` builds each character as a pair with himself. The twin is that half mirrored in the page.
- **Morph, not wipe:** `match.mjs` lays eyes, nose, ears, claws and the outline of the head on each other, so every point has a partner, about 3 mm off on average. `way.x` is the place along the sweep, the same for both. Near the line each point moves over to its partner, so at the line both are one shape, and each is drawn on its own side. Down an arm, a tail or an ear the line runs as a ring, root to tip.
- **Eyes and nose** also mix their colours. **Whiskers, fur, claws and glasses** sink into the skin and grow out of it.
- **Room for two heads:** `APART` in `prep.mjs`; the ear turns were found by `rest-ear.mjs`.
- **Busts:** the two bodies are now the same shape, so once merged both skins lie in the same place. The hidden one is tucked 5 mm under, or the spots flicker.
- **For the second cat** ("We will do 2nd cat later": the Medium sized cat): add his half to `prep.mjs` and check that `marks` in `match.mjs` finds his eyes, nose, ears and claws. He needs a `fit` in `merge.mjs`, and partners on the dog and on the Thin cat.
- Rough spot: a few crumbs at the fork of the necks in the first few percent, seen only close up.
