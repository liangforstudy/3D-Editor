# Handover: the Thin cat's and the Dalmatian's wrists and armpits

For the agent who takes this on. Asked for by the user, 2027-01-02. The Medium cat is done and is the example to follow. Nothing here has been started.

**Read first:** `AGENTS.md`, `tools/README.md`, and this. Repairs that leave their looks alone can go ahead; ask the user before anything that changes how they look standing still.

![Today's Thin cat and Dalmatian, and the repaired Medium cat](wrists-and-armpits.jpg)

Made from `examples/` on 2027-01-02. Make the same pictures again after every change:
```
npm install
node --max-old-space-size=5500 tools/bends.mjs thin.jpg examples/thin-cat-open-bald.json tools/bends.thin.json
node --max-old-space-size=5500 tools/bends.mjs dog.jpg  examples/dalmatian-face.json     tools/bends.dalmatian.json
```
The Thin cat's arms hang in his recipe, the Dalmatian's are straight out (T-pose). So the same angle means something else on each: the case files allow for that.

## What is wrong, in this order
| | Who | What you see |
|---|---|---|
| 1 | Thin | **A ring round the wrist**, also at rest. Bent or twisted it opens to a step, worst twisted |
| 2 | Dalmatian | **Twisted 90 the wrist pinches** to a thin neck. He has no ring |
| 3 | Dalmatian | **Bent up 60 the wrist breaks** in a sharp corner on top, and the underside bulges |
| 4 | Dalmatian | Arms hanging: a sharp crease at the front of the armpit. Arms up 60: a tight notch on top of the shoulder. A thin slanting line between neck and shoulder, in every pose, also at rest |
| 5 | Thin | Arms up 120: a hard corner in the armpit and a hollow behind it. Arm forward or across: a fold at the shoulder |

The armpits are better than `fix-arms-and-medium-cat.md` says: both recipes already have `softenNear` there. Start with the wrists.

## Where to change it
**Thin cat:** `tools/examples/thin-cat.mjs`
- `ARM` (line 64) is the arm of the Body. It stops at the wrist with a rounded end, and `handArm` (line 81) begins inside it: that end is the ring
- `softenNear` on the Body (line 167) for the armpits; `J('Wrist',...)` with `bend` .06 (line 180)
- Measured in sheet pixels; `P`, `X`, `Y`, `Z` turn them into metres
- Four files: `cd tools/examples`, then `node thin-cat.mjs ../../examples/<name>.json` with nothing (`thin-cat`), `--bald` (`thin-cat-bald`), `--open` (`thin-cat-open`), `--open --bald` (`thin-cat-open-bald`)

**Dalmatian:** built in steps, each from the file before: `dalmatian-rig.mjs` > `dalmatian-skin.mjs` > `dalmatian-dog.mjs` > `dalmatian-face.mjs` > `dalmatian-explorer.mjs` (commands in `tools/README.md` and at the top of each)
- Wrist joint and its `bend` (.07): `dalmatian-rig.mjs` line 12. `softenNear` for his armpits: `dalmatian-dog.mjs` line 27. Body and Hands share the shapes at the seam: `dalmatian-paws.mjs` line 72
- The earliest step you change decides what has to be built again: everything after it. From `dalmatian-rig.mjs` on that is `dalmatian-open`, `dalmatian-dog`, `dalmatian-face` and `dalmatian-explorer`
- His spots are painted on Body and Hands both. Keep the halves the same at the wrist (`dalmatian-dog.mjs`, line 80)

Checked on 2027-01-02: `thin-cat.mjs`, `dalmatian-dog.mjs` and `dalmatian-face.mjs` give exactly the files in `examples/`. So a difference is yours.

## What worked on the Medium cat
`tools/examples/medium-sized-cat.mjs`, "how he bends":
- **Ring:** the arm of the Body runs on into the palm and gets thinner than the hand over about 5 cm, so the two skins cross at a very flat angle. Same joints on both sides (`Elbow`, `Wrist`), so they bend as one. This should carry over to the Thin cat almost as it is
- **`bend` of the wrist** from .07 to .11: softer when bent and twisted
- **Armpit:** `softenNear` with *fewer* rounds looked better than with many (120 on the bald one, 66 under fur, from a first try of 450). Too many pull a sheet of skin from the ribs to the arm
- Do it **after** the hair is made, or every lock lands somewhere else

## Ideas for the Dalmatian's twist, not tried
- A longer `bend` alone helps only a little: a twist over a short piece always pinches
- Share the twist: a joint halfway down the forearm that takes part of it. Count the joints first (the app holds 64), and every pose would have to turn it as well
- An automatic shape that puts the thickness back at 90 degrees: a shape with `joint` and `turn`, as "Mouth shut" has (`MATHS.md`)

## Done when
1. No ring, step or hole at the wrist: at rest, bent 60 both ways, twisted 90 both ways
2. No sharp crease or notch in the armpit pictures
3. Standing as they stand today they look the same: compare old and new pictures, furry and bald
4. `tools/skincheck.mjs` is no worse than before. Run it on the old file first
5. The app holds 480,000 triangles. The Dalmatian with expressions has 470,000 already, so don't make his skin finer
6. Tests: `npm run test:some -- maths rig dog tools player building`, about 21 minutes. One checks the Thin cat's shoulders in T-pose

Things that cost time here: set `CHROMIUM` to an installed browser if the tests stop at once with "Executable doesn't exist". The pages need two packages that `package.json` may not have put there: `npm install --no-save meshoptimizer@^0.22.0 jsdom@^25.0.1`.

## Afterwards
- **Merge playground v3** (branch `merging-characters`) has copies of both. `bake.mjs`, `shape.mjs`, `twins.mjs`, then `page.mjs`: commands in `tools/catdog/v3/README.md`. All six `-to-` files depend on the models, so run `twins.mjs` without `ONLY`. It now tells claws from pads in another way than when the Thin cat and Dalmatian pair was last made: look at their hands afterwards. `bake.mjs` also runs `shoulders.mjs`, which spreads the shoulders once more: look at the armpits there too
- **Goo deer** and **Table for two** have packed copies of the Dalmatian, and Table for two of the Thin cat. They keep working with the old ones. Ask the user before making them again
- v1, v2 and the cat and dog page stay as they are
- Move the line in `ROADMAP.md` to `DONE.md`, and tell the user what nobody has tried on an iPhone yet
