# Merge playground v3: the shared body, the third leg, whole heads, the mixer and Divide

https://liangforstudy.github.io/3D-Editor/experiments/merge-playground-v3/ . v2 with these things added; v2 and its address stay as they are. Plan: `plans/one-skin.md` on `main`.

- `shared.js` **the shared body** (the user, 2027-01-02: "Meet halfway"). When the page loads each character gets a map of his trunk: how far round and how high up, and how far out his skin is there. So no files for pairs. Two who merge go halfway to each other close to the line (20 cm), after the bones, with the bones of both; the outer sides stay their own. `WITH`: who has it (all three since 2027-01-02). Only for pairs who stand or are upside down; on all fours it fades out.
- `legs.js` **the third leg** (the user, 2027-01-02), as on the cat and dog page: the inner legs meet and stand as one, swing out behind as a third tail without the paw, which shrinks and sinks in. Backwards when pulled apart. `PACE`: seconds for all of it. For any two single characters side by side who stand.
  `TAPER` in it: as wide as one at the hips and legs, flowing out to two at the shoulders, the app's own rule (`TAPER` in `tools/examples/merge.mjs`; the user, 2027-01-02). It comes as the inner legs go.
- `heads.js` **two whole heads** (the user, 2027-01-02), cheek to cheek as on the cat and dog page: eyes, noses, glasses and ears all there, only bodies and necks are cut. `INNER`: where the inner ears go. `HOW.apart`: how far apart.
- `mix.js` **the second slider turns one into the other**, as Mix does there: a line over head and body, down the arm and down the leg. On the first 70% of each half he becomes the other one (two dogs or two cats, two heads), on the rest the two become one. A hidden stand-in does it, see the top of the file.
- `twins.mjs` which place on the one is which on the other, worked out before: run it again after every change of a model (2 min; `ONLY=medium` does the four pairs with him in 75 s). Files `<who>-to-<other>.json`, six, 13 MB together. With three kinds each has two others: a character has the places for one of them at hand at a time (`c.twin`), whoever he is merged with, and changes over by himself (`pairs` in `mix.js`, `c.pair` in the engine). With the mouth shut, what is hidden between the lips stays as far behind the skin as on himself (`open` in the files of the pairs with the Medium cat). Without them the second slider is as in v2.
- `one.js` **one head, and as many tails as heads** (the user, 2027-01-02). One head: both heads, necks and tails are held in one pose, both faces go halfway to each other, and the line follows the middle of the face instead of a flat wall. Two or three heads: as many whole tails, `SPREAD` degrees apart.
  One line for both from the chest to the chin (`oneLine`), in the room, so neither shows through at the throat. The eyes are at one height (`eyes`); with the Medium cat, whose face is 12 cm further forward, they meet that way too.
  **Head size** (`SIZE`, the user, 2027-01-02): a slider. Both heads are always as wide as each other, from the cat's width to the dog's, also on their own. The Medium cat's is the widest (39 cm), so his shrinks: to 83% at the dog's size.
  **Mouth** (`MOUTH`, the user, 2027-01-02): a slider, shut to open. The models have a bone `jaw`, teeth and a tongue for it. `twins.mjs` matches the two with their mouths open, or the lips pull strings. `WIDE`, how far they open, is in both files. The recipes give the lips another shape when the mouth shuts: `bake.mjs` keeps both (`lip` in the model), and `lips` goes from one to the other.
  The edge between the two: both heads are lined up across the face, not along the body, and the second skin goes a little under the first (`tuck`). Otherwise both show in a strip on the forehead.
- `front.js` **front to back, back to back, front to front** (the user, 2027-01-02). Both go into one place, joint by joint; the line follows the middle of every limb, of the trunk and of the head, and both skins end on the same surface there. Two heads: two whole heads beside each other and two tails; one head: half and half, one tail. Back to back the tails come out at the sides. For any two kinds.
- `row.js` **three heads** (the user, 2027-01-02), of one character or of three in a row: the two outer ones make the body, as if they were merged with each other, so everything for two holds for them as well (shared body, hips, one head, tails). The middle one has only a whole neck, head and tail, a bit higher up. With two heads or one he doesn't show, and with one head the line to him goes the same way as the one between the outer two (`aOneI`), or there is a hole in the throat. This replaces the thin line of his chest (the user, 2026-12-31), which was there to give his head room.
- `taur.js` **taurs and trains** (the user, 2027-01-02: "check taurs next"). The one in front stays whole; the trunk of the one behind is a tube whose end is led onto a ring on the other one's rump, a little under the skin. Nose to nose both ends meet on one ring. **No tails in the middle** (the user, 2027-01-02): whoever has somebody behind him has none, none of his heads (`tailless` in the engine). `HOW`: size and place of the ring. `lanes`: two taurs beside each other count as one join for the two in front and one for the two behind, so that everything for two holds for them. Side by side on all fours the body is shared too, and the heads are whole.
- **To find holes:** Look, Colours, **Inside** (the user's tip): blue outside, red inside. `colour=3,fur=0` in `look.mjs`.
- `soften.js` **Divide**, hard to soft (`../soft.mjs`), on every line between two kinds. The black spots only where a Dalmatian is one of them.
- `look.js` the fur off, a colour for each body part, plain clay.
- `switches.js`, `switches.html`, `style.css` the Look panel. Remembered on the device under names of its own.
- `../playground/engine.js` has hooks for these (`shared`, `look`). Without them it is v2 as before: same pictures, same checks.

```
node tools/catdog/v3/page.mjs                              # -> out/playground-v3/: copy to experiments/merge-playground-v3/ on main
node tools/catdog/v3/look.mjs out.jpg "over=0,body=1;..."  # pictures; its first lines say how
PLAYGROUND=playground-v3 node tools/catdog/playground/check.mjs merge above   # v2's checks on v3, play.mjs too. In `seen`, "starts without words" fails on purpose: v3 has the Look button
```

**Models of its own** (the user, 2027-01-02: "there's an update to these models already"). `bake.mjs` takes the Thin cat (`thin-cat-open`, pose Standing straight, 30 December) the Dalmatian (`dalmatian-face`, 29 December) and the Medium cat (`medium-sized-cat-open`, pose Standing straight, 2 January) straight from Examples on `main`. v1 and v2 have them by way of the old merges, which make both bodies anew: that gave the jagged shoulders, the tear between the cat's legs and the hole in the dog's back. Again after a change in Examples:
```
MAIN=../repo node --max-old-space-size=5500 tools/catdog/v3/bake.mjs     # MAIN: a checkout of main, with node_modules
ANYDIR=any3 ONLY=thin,dalmatian,medium node --max-old-space-size=5500 tools/catdog/any/shape.mjs
node tools/catdog/v3/page.mjs
```
v1 and v2 keep their old Medium cat.

Five checks fail on v3: "852 x 283", a slider over the grid button, in v2 as well since the grid came; "starts without words" on purpose; "cat behind dog" by 1 cm (.09, allowed .08); "three heads at rest" only because it samples fewer points of the bigger model; "fingertips" because the new dog's palms and fingertips reach about as far.

Known: between the Medium cat and the Dalmatian with one head, from the side, a bit of the dog's throat shows its inside under the chin. Revealing one side still leaves slivers of the other's head and arm. A few small creases at the Dalmatian's armpit.
