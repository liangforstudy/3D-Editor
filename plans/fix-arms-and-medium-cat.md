# Handover: armpits, wrists, and the Medium cat

**The Medium cat is done. For the Thin cat and the Dalmatian read [wrists-and-armpits.md](wrists-and-armpits.md) instead:** it is newer, and parts of the tables below are out of date. Still open here: his clumpy fur, three bones in each finger.

For the agent who takes this on. Asked for by the user, 2027-01-02: "let another agent fix the armpits, the wrist and everything wrong with the medium size cat (for the jaws, he can take inspiration from the current models)". Another session works on Merge playground v3 at the same time.

**Read first:** `AGENTS.md`, `tools/README.md`, `plans/merging-characters-notes.md`. Talk a change of his looks through with the user before building; repairs that leave his looks alone can go ahead.

![Row 1 and 2: Medium cat. Row 3 and 4: his armpits and wrists. Row 5: the Dalmatian's wrist. Row 6: the Thin cat's](fix-arms-and-medium-cat.jpg)

## Done on 2027-01-02, for the Medium cat only
In `tools/examples/medium-sized-cat.mjs` ("how he bends"), `medium-sized-cat-mouth.mjs` and `medium-sized-cat-face.mjs`:
- Armpits and shoulders: `softenNear` on his Body. No ridges, and the lump beside the neck is gone. With the arms straight up the armpit is still a fairly sharp corner
- Wrists: the arm now runs on into the hand and thins out under its skin, so there is no ring, also when bent or twisted. The Thin cat's still has to be done: the same few lines would do it
- Jaw, tongue, teeth, 12 face sliders, 9 expressions: new Examples "Medium sized cat, open mouth", furry and bald. The lower lip follows the user's paint-over: dark, with lighter gum inside it
- Poses Standing straight and Straight T-pose, a handle on every fingertip
- Hair now follows softened skin (`rooted` in `js/maths.js`). The Thin cat had the same fault: his hair stood off his shoulders with his arms up

**Not done:** the Thin cat's and the Dalmatian's armpits and wrists; fur that looks like clumps (ask the user first); three bones in each finger; his thin fur under a raised arm. He is in Merge playground v3 since the same day.

## What is wrong, as seen on 2027-01-02
Pictures made with `tools/bends.mjs` from the recipes in `examples/`.

### Armpits and shoulders
| Who | What you see | Where it comes from |
|---|---|---|
| Medium | Arms out 60 degrees: fine ridges in the armpit, a hard corner where arm meets ribs. Arms up 120: the shoulder folds in on itself, a lump beside the neck | The recipe's own weights go from body to arm within a few centimetres |
| Medium | Creases where the arm crosses his chest (Ready to fight, a little in Wave hello and Claws on the cat and dog page), hidden by his fur | The same. Already in `ROADMAP.md` |
| Medium | Under a raised arm he is thin on fur. On the page only, `underarm` in `tools/catdog/open/bake.mjs` fills it in | Not in the recipe |
| Thin | Arms out: ridges in the armpit and under the collarbone | The same |
| Dalmatian | Arms up 60: a tight notch on top of the shoulder. Arms down: a sharp crease at the front of the armpit. In Merge playground v3 both show more, as he is made from his T-pose there | The same |

**A repair exists, but not in the app.** On the branch `merging-characters`, `tools/catdog/open/shoulders.mjs` spreads the change evenly and adds a bone that turns half as far (`cap`). It runs when the pages are baked, so the models in Examples still pinch. The fix belongs in the recipes or in `js/rig.js`, so that every page and the app get it. If it goes into the recipes, check that `shoulders.mjs` doesn't do it a second time.

### Wrists and hands
| Who | What you see |
|---|---|
| Medium, Thin | A ring round the wrist, also at rest: the Body ends there as a sleeve and the Hands part begins inside it. Turn the hand and the ring opens to a step, worst on the Thin cat |
| Medium | Wrist bent 60: a fold at the heel of the hand, the forearm keeps its width and sticks out |
| Dalmatian | No ring (one skin), but twisted 90 the wrist pinches to a thin neck, and bent up 60 it breaks in a sharp corner |
| All | The hands twist over in one frame at the end of Big stretch and Claws on the cat and dog page (`ROADMAP.md`) |
| Dalmatian | His palms face back in his own Standing pose. v3 turns them by hand: `turn` in `tools/catdog/v3/bake.mjs` |

Ideas: blend the hands into the arm as one skin (or let the two overlap with the same weights and the same colour), and share the twist between elbow and wrist, a third of it halfway down the forearm.

### Medium cat, the rest
- [x] **His mouth can't open.** No `Jaw` joint, no hollow, tongue or teeth. See below
- [x] **No faces.** The Thin cat has sliders for lids, gaze, pupils, brows and lips, and 8 expressions; the Dalmatian has 25. Medium has no sliders at all. Nobody's eyes shut fully yet, and he already has a part Eyelids of his own to build on
- [ ] **His fur looks like clumps** (`ROADMAP.md`, section 18, also for the Thin cat). Ask the user what it should look like first
- [x] **No straight standing pose and no T-pose.** He has Standing and two tail poses. The Thin cat's Standing straight is what the merges use
- [ ] **Fingers have two bones**, the Thin cat's have three (`Index`, `Index mid`, `Index tip`); his little finger is called `Little`, theirs `Pinky`. Use their names if you can, or the pages need a translation
- [ ] **His body is coarser than the others'**: `detail` .0105, the Thin cat .0055. That shows at the waist
- [x] **Not in the shared body, the mixer or Divide of Merge playground v3.** Done on 2027-01-02, straight from Examples in the pose Standing straight: His belly fur and waist give a ragged edge there. See the last section
- His recipe has not changed since 2025-12-25, so the pages show his newest version

## The jaw
Copy what the two others do:
- `tools/examples/thin-cat-mouth.mjs` (nearest to him; run by `thin-cat.mjs --open`): a jaw on its own bone, a hollow mouth, tongue, fangs and teeth. The recipe **rests with the mouth open**; the shape "Mouth shut" turns the `Jaw` joint back by 34 degrees onto the closed head
- `tools/examples/dalmatian-mouth.mjs`: the jaw is part of the head's skin, so the corners stretch. The order matters: add, cut, add inside. 31 degrees
- Joints `Jaw` and `Jaw tip`, parts `Tongue`, `Upper teeth`, `Lower teeth`. Use exactly these names: the pages look for them
- Faces afterwards: `thin-cat-face.mjs`, `dalmatian-face.mjs`

Mind his own shape: a wide flat muzzle that turns down, and a chin that hangs lower than his shoulders. With the mouth shut he must look as he does today. There may be no drawing of him with his mouth open: ask the user for one, or show him a first try before going on.

## How to work on it
```
npm install
node tools/examples/medium-sized-cat.mjs out.json          # his recipe; add bald for no fur
node --max-old-space-size=5500 tools/bends.mjs out.jpg examples/medium-sized-cat.json tools/bends.medium.json    # the pictures above, rows 3 and 4
node tools/skincheck.mjs examples/medium-sized-cat.json out.png --bend 35      # red stretched, blue squashed, yellow folded over; worst places listed
```
1. Make pictures before you change anything, and the same ones after: clay and fur off shows creases, real colours with fur shows what the user sees.
2. Keep his name, part names, joint names and size. Keep the old version reachable, as the others have (`examples/` with an entry in `examples/index.json` and a picture).
3. Try it in the app itself: open him, move the arms in the Rig tab, play the poses. Say so if nobody has tried it on an iPhone.
4. A good result: no ridge, corner or hole with the arms at 0, 60, 90, 120 degrees, forward and across the chest, the wrist bent 60 both ways and twisted 90; standing as he stands today he looks the same as before.

## Afterwards: into the pages
Those are made on the branch `merging-characters`. Tell the user when the models are done, he may want the other session to do this.
- Merge playground v3: add `medium` to `WHO` in `tools/catdog/v3/bake.mjs` and run it, `shape.mjs` and `twins.mjs` (commands in `tools/catdog/v3/README.md`). `twins.mjs`, `heads.js` (`INNER`) and `WITH` in `shared.js` need him as well. The same for a new Thin cat or Dalmatian: after any change of a model, `twins.mjs` has to run again, or the page falls back to the old slider
- The cat and dog page and v1, v2 have copies of their own. v2 stays as it is (the user)
