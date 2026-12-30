# PLAN: one body for everything

The user, 2026-12-30: "the model still fade from one model to the next tho", "Can one system does the models instead?", and "it will add taur support as well maybe an api system that can hook into it when we add stuff on it?"

**Status: test page built (2026-12-30). The user: Mix and Puff run at 60 pictures a second, merging and separating feel like 60 and very smooth; for a moment the models sometimes don't connect. Now talking about how the bodies should melt and share, before more is built:** [One body](https://liangforstudy.github.io/3D-Editor/experiments/one-body/). Code: branch `merging-characters`, `tools/catdog/one/`, notes in `tools/catdog/README.md`, "One body".

## Decided by the user (2026-12-30)
- One system for all models. First a test page, then the rest bit by bit. The live page stays as it is meanwhile.
- Where the shapes differ, **Mix's look wins**.
- Features plug into the body through a system of hooks. Taurs should be possible too.

## Now: three kinds of model
Turntables (bones), merge (whole bodies that melt), Mix (halves that turn into each other). Every change from one to another is a fade.

## Then: one skin, and add-ons
Mix's skin is the body: his right and left half together are all of him. Every point knows its place and bones on him standing alone. **Everything he can do is an add-on** (`body.js`), with: when it is on, its numbers, code that moves points, code that colours them, and what happens as time goes by. What is off costs nothing.

| Add-on | State |
|---|---|
| Mix's line | the body itself for now |
| Merge and pull apart | works on the test page |
| Puff, the example | works on the test page |
| Sitting and the fold | exists for this skin in Mix, to be turned into an add-on |
| Idles and dizzy | written for the turntables' models; the bones have the same names |
| 1 head, absorbing | Mix's part exists; the tug of war comes with the merge |
| Taur | see below |

## Steps
- [x] 1. Test page: stand, merge, Mix, pull apart
- [x] 2. The user tried it: smooth
- [ ] 2b. Skins that always connect. Fixed: a hole down the back at the start of pulling apart. Still open for a moment: the root of the cat's tail seen from behind, and the hips while the two inner legs turn into the tail (10th time, at 0.9 s). `holes.mjs` finds them. How they are closed depends on how the bodies should melt
- [ ] 3. Two Thins and 1 head, on the test page
- [ ] 4. The turntables' idles and dizzy on this skin
- [ ] 5. Sitting as an add-on, so he can also be pulled apart from there. That needs a way to get up: `merge-any-two.md`, "How he sits and gets up"
- [ ] 6. Into the live page, in place of the three models, together with step 4 of [one room](one-room.md)
- [ ] 7. Thin cat + Medium sized cat get their merge, on this body
- [ ] 8. Taur

## Taur
What the hooks can't do yet, and need first:
- **Parts:** an add-on that brings skin and bones of its own (a second trunk with four legs) and says where it is joined on, and which of his own parts it hides.
- **Bones as a list of chains** (trunk, arm, leg, tail, as many as there are). Today the merge counts on one trunk, two arms and two legs a side.
- **The line** has to run through the new parts too, so that Mix works.

**The user (2026-12-30): both.** Two normal characters start the taur, one in front and one behind; they can connect front and back. The finished taur can merge with somebody again, and repeated many times that gives a train. So a body can't count on one partner: it needs places where another one can be joined on, and what comes out has such places too.

There is a Cat centaur in Examples (`examples/cat-centaur-v3.json`) and a Snow leopard taur in the roadmap.

## Measured (2026-12-30, on a slow software renderer, only good for comparing)
Merging takes about 15% longer to draw than the live merge, with as many triangles. Mix is as it was. The change into Mix: 0.007% of the picture differs in the last frame, so no jump.
