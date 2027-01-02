# PLAN: one skin

**First version live, 2027-01-02: [Merge playground v3](https://liangforstudy.github.io/3D-Editor/experiments/merge-playground-v3/)** (the user chose the name; the Mr. Potato Head version, which was to be V3, needs another number). Waiting for the user's verdict, also on the iPhone. Code and notes: `tools/catdog/v3/` on `merging-characters`.
- **Decided by the user (2027-01-02): the two meet halfway.** Close to the line both trunks go to the same shape, further out each keeps his own. Thin cat and Dalmatian only so far; side by side, one on top of the other, front and back.
- **Asked for by the user (2027-01-02): the third leg rule of the cat and dog page.** The inner legs join into one leg, half of each, which becomes a third tail and sinks in; backwards when pulled apart.
- Fur on or off, real colours, a colour for each part, or clay, and the old body to compare: the **Look** button.
- **The newest Thin cat (30 December) and Dalmatian (29 December) are in v3 since 2027-01-02 (the user's hint).** The jagged shoulders, the tear and the hole seen with the fur off came from the old merge files, not from the characters; v1 and v2 still have them. The Medium cat has no newer version.
- **Asked for by the user (2027-01-02), live since then, as on the cat and dog page:** two whole heads; the second slider turns one into the other (Mix); hard to soft (Divide, under Look); hips as wide as one and shoulders as wide as two ("a narrower crotch than near his shoulders, like in the app").
- **Decided by the user (2027-01-02): as many tails as heads.** Side by side, front to back, back to back and front to front. Back to back they come out at the sides, and with two heads both are whole and beside each other, whichever way they face (both Claude's choice, not confirmed). With two heads this replaces the single tail split down the middle.
- **Three heads work (asked for by the user, 2027-01-02)**, for one character and for three in a row. The one in the middle has a whole neck now instead of the thin line of his chest (the user's rule of 2026-12-31, for room for his head): Claude's choice, not confirmed. With one or two heads he doesn't show.
- **Taurs checked and closed (asked for by the user, 2027-01-02)**: standing, on all fours, trains, curled up, nose to nose, side by side. **Decided by the user: no tails in the middle of a taur.** So with two or three heads in front there is only the tail at the back, which goes before "as many tails as heads".
- **The user's tip (2027-01-02): one colour each for the inside and the outside**, then every hole shows. In v3: Look, Colours, Inside.
- Claude's choice, not confirmed: at about 70% of the second slider there are two dogs or two cats with two heads, and the last part makes one single character of them, as in v2.
- Next: the Medium cat, once his model is repaired: [handover](fix-arms-and-medium-cat.md).

What follows was written before that.

For whoever goes on from here. The user, 2027-01-02: "the next agent will do the skin, as well as the remove the fur and recolour the model idea."

It builds on [Merge playground v2](https://liangforstudy.github.io/3D-Editor/experiments/merge-playground-v2/). What was decided before: [one-body.md](one-body.md).

## What the user means (2027-01-01)
- **"One body" is one skin and acting as one**, with shared memories from the conjoined.
- **At the line, both looks are wanted:** colours that change gradually (as in Mix), and a clean line. The shape flows smoothly either way.
- **Minds are for later.** Usually two heads are two minds sharing one body. Those without heads: the user isn't sure, but they behave on their own.
- **Taking apart:** a limb can be taken off a cat at any time, also with the dog on top. To take out a whole cat, the dog on top has to come off first.
- From before: like plasticine, no strings, no drawn-out neck, a bulge as in the live merge. No animations before the skin is seamless.

## The order (the user's plan)
- [x] **1. Fur off, and the model recoloured**, to check for dents and impossible arm positions. Show it to the user.
- [ ] **2. Only then fuse the skin cleanly.**

## Step 1: fur off and recoloured
Where things are (`merging-characters` branch):
- `tools/catdog/any/shape.mjs` makes the characters' files. It marks the fur: `isFur` is `S[v]>>1===2`, and fur is simplified apart from the skin. The same `S` is in the finished files, so the fur can probably be left out in the page, without making the characters again.
- `tools/catdog/playground/engine.js` loads the files, works out the skins on the graphics chip and draws them.
- `tools/catdog/playground/parts.js`: the body parts, for a colour each. An earlier tip in this project: colour every body part to spot clipping.

Not checked yet: whether the skin under the tufts is whole, or has holes or dents of its own.

Worth looking at in every pose: side by side, front and back, face to face, one on top of the other, upside down, on all fours, a taur, two taurs beside each other, two and three heads.

Claude's suggestion, not confirmed: a switch on an address of its own (as `?debug` and `?fps`), so that the normal page stays as it is.

## Step 2: fusing (Claude's proposals, not confirmed by the user)
- Match every character once to the same basic body, so that all know each other's partner points. Mix does this for each pair. Extra heads, taurs and trains still need a real join.
- One slider from a clean line to a gradual change, as Divide does in Mix.
- First test: only the waist, the Dalmatian on top and one cat below.
- A record for each creature (members, joins, shared pose and memory). v2 has none: it follows the joins every time.
- Shared memory: what happens while merged is kept together, each takes a copy along when pulled apart, and the same group goes on where it left off.

## Known flaws of the skin today
- The cats' stripes smear close up, as the dog's spots did.
- The cats are hollow where they are cut open (the dog is filled), and a bit of the dog's mouth can show.
- Smudges at the line, and a thin crease down the chest with three heads.
- Arms cut at the waist from above.
- Cat and dog side by side on all fours: the cat's back is higher than the dog's, as each keeps his own leg length. The user was asked whether to level them; no answer yet.

## Left open in v2 (not about the skin)
- Can't be done yet: two taurs upside down; front and back on all fours; towers of more than two on all fours or upside down; anybody behind or in front of two beside each other on all fours.
- **Speed:** a merged one at rest was drawn 4 times a second on the iPhone. Fixed on 2027-01-02; the user's iPhone now shows 60 fps, 60 drawn, with the three-headed cat alone. A new skin must not undo that: see "Breathing costs next to nothing" in the README.

## How to work on it
- Code: branch `merging-characters`, `tools/catdog/playground/`. Notes: `tools/catdog/README.md`, "The Merge playground, version 2". Live page: `experiments/merge-playground-v2/` on `main`.
- Copy `experiments/merge-playground/models/*.json` from `main` to `out/any/` on the branch (`out` is not in git).
- `node tools/catdog/playground/page.mjs` builds `out/playground-v2/`. To publish, copy its `index.html` to `experiments/merge-playground-v2/` on `main`.
- Checks: `check.mjs` (the groups you touched, and `seen`, which needs a browser), `rules.test.mjs`, and `play.mjs 1 300` for random play. All passed on 2027-01-02.
- None of this was tried on a real iPhone by Claude; the user does that.
