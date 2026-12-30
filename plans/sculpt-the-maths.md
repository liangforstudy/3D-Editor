# Plan: Sculpt the maths

Written 2026-12-23. Status: steps 1 to 3 built on branch `maths`, with a test page at https://liangforstudy.github.io/3D-Editor/maths/ (see As built). Not in the live app, not yet checked on the iPhone. Expands [ROADMAP](../ROADMAP.md) section 10, "Edit a maths recipe in the app and rebuild in place".

## Decided by the user
- Two modes: sculpting the maths (the recipe's shapes), and the real sculpting as it is today.

- Approved building steps 1 and 2 on a test page called "maths".
- Asked for Inflate, Clay, Smooth and the handles, and for glossy and see-through surfaces to work in real time (2026-12-25).

## Rebased on main (2026-12-30, asked for by the user)
- The branch now holds everything `main` has: the new characters, expressions, blinking, Animate, clothes, printed labels. Its own commits were replayed on top. Two of them were dropped, as `main` had them already (the T-pose button, the dolphin examples).
- What sits on a shape now also covers what recipes learned since: clothes (`sheets` and where they open to, on the part they are worn on), swinging hair, growing `spots`, lines and pins that move lips, brows and eyelids, parts that grow in, and the two forms of `into`. Done keeps animations. Spots added by hand count as worked on.
- Known: an Area doesn't push clothes out, so a swollen belly can come through a shirt.
- To bring it up to date again: `git rebase origin/main` on this branch. Its history is rewritten by that, so others must fetch it anew.

## As built, step 3 (2026-12-25)
- Inflate and Smooth work for as long as the finger is down. Clay lays a new shape along the stroke, on the part and joint under it. Strength slider for these three. Invert: thinner, carve, sharper joins.
- Handles: tap a shape, then dots: white moves a point, teal sizes, gold turns the way it looks from the camera. Dragging the shape itself moves it whole. Numbers opens sliders. Copy, Cut out, Delete shape. A shape on the middle line stays on it.
- Cuts show red with Handles, or with Clay and Invert. Cuts bigger than 18% of the model's height are left out (helper planes, like the dolphin's).
- Every part has its own material in Maths, dressed by `js/finish.js`, so glass, brass and gloss show during drags. Surface works there on the part last touched and is written to the recipe. A surface changed outside Maths is copied into the recipe on entering, and no longer counts as sculpting on the model.
- Skin and spots follow only their own part. Small parts ride on the next bigger part they touch (rivet, cup, arm, body), biggest first.
- Known: thin things such as the frog's glasses can look dashed in Skin view until Done. Inflating the dolphin's belly a lot swallows part of the shoulder cups, as they stay with the arms.

## As built, 2026-12-25 later (asked for by the user)
- Size circle, in every tab with a Size slider: round the middle of the view, 0.25 s in, 1 s out (the user's choice). Its size is the brush at the distance of whatever is in the middle; with Clay in Maths it is the thickness of the roll. On branch `maths` only, not in the live app.
- Handles: on touch a dot wins from 44 px away over any shape. A plain tap further than 26 px from it still picks the shape under it. A drawn tube gets a point about every 56 px as it is drawn, more where it bends, and every point has its dot. New violet dot moves a whole tube. After a Clay stroke its shape is already chosen.
- Limbs that are two separate parts (only the dolphin's legs) now change as one: Clay, Handles, Numbers, Copy, Cut out, Delete. `twins()` in `js/warp.js` works the pairs out from their positions. Tubes carved before this stay on one leg.
- The skin follows handles and Numbers during the drag, cuts included: it bends at once and fresh rough skins keep replacing it (about 0.2 s each on the dolphin, on a computer).
- Dots within 14 px of each other show a number, the total in that stack. It sits inside the top dot, in the colour of its outline, not beside it like a notification badge (the user's choice). A dot covered by another shows none. Tapping a stack goes to its next white dot; dragging moves the chosen one.
- Buttons for the chosen white dot: Add dot (halfway to the next one), Extend (past either end), Delete dot (down to 2).
- Save sign under the shape or triangle count: Saving, Saved, Not saved. Saved shows only once everything is stored.
- The user's own dolphin (2026-12-25, "not perfect, but close"): two cut tubes on each foot, slimming the outer and inner edges. Then smoothed heels, soft ankle bones (the user picked the softest of three) and flatter toes, and at the user's wish it overwrote the Dolphin example in the live app. `examples/dolphin.json` is now the master copy: running `tools/examples/dolphin.mjs` over it would lose this. "Dolphin v2" (`examples/dolphin-v2.json`, 2026-12-25) is the same with thumbs split off the front edge of the flippers, matched to the user's drawing, with their own joints and two saved poses, Thumbs open and Thumbs closed; the one without is listed as "Dolphin v1". Both: the leg and tail tops end 0.008 inside the glass with a finer grid there (`fine`), or the thin rim under the brass rings comes out jagged.
- "Dolphin v3" (`examples/dolphin-v3.json`, 2026-12-26, added to Examples at the user's wish, on top of v2; also a master copy): v2 with the arm from the user's newer top-view drawing, traced over his screenshot. The thumb is further back, shorter and plumper; the gold shoulder cups are slimmer and narrow until they hug the arm (the heights are Claude's guess, as the drawing is only from above). The wrist, elbow and thumb joints moved to fit, and Thumbs closed is refitted. The 8 rivets buried inside the old cups are gone: they never showed.
- Cut tubes of any length can be picked; the 18% limit now only hides big balls and boxes.

## As built, 2026-12-25: Area (asked for by the user)
- New Maths tool **Area**: paint a spot (pink, Strength adds up; Eraser, in the panel and the tool row, rubs out. It was called Invert, which the user couldn't find), then Amount swells it out or sinks it in, up to 15% of the model's height. Soft edge slider. Flip area protects the painted spot and changes the rest of that part (the user asked for both this and deflating). Extrude pushes it all one way. New, Next and Delete area.
- Saved in the recipe as `areas`, apart from the shapes, so it can be changed or deleted later. `js/areas.js` is used by the quick skin, the live preview and the full build. Format in MATHS.md.
- Paint does not go across gaps (a hand beside the belly) or onto skin facing away (the back).
- An area starts on one part; pairs of legs share one. Smaller parts and feathers on it ride along whole.
- Add parts (asked for by the user): tap other parts to take them into the area or leave them out. They change where the paint reaches them; Flip area counts all of them. Thin parts (rings, bands) follow the skin they lie on.
- Known: sinking the dolphin's belly near the legs leaves the brass rings standing free unless they are added too. Joints don't move with an area. Not yet checked on the iPhone.

## As built, 2026-12-25: what shows, and a shorter tool row (talked through with the user first)
- The user goes back and forth between Handles, Shapes and Skin, and wanted Front and Side view beside those. So all four sit on the right edge in Maths: a Shapes and a Skin slider, Front, Side. They replace the Both / Shapes / Skin buttons.
- Drag a slider to fade. A tap hides that one and shows the other in full; another tap brings both back as they were. Area shows only the skin.
- Tool row: Done | brushes | Handles | options of the chosen tool | Surface, Solid glass, More. More holds Start over and Export JSON. New, Next and Delete area are in the Area panel.

## As built (2026-12-23)
- Maths is the first tab. Buttons: Done, Grab, Both / Shapes / Skin, Front view, Side view, Start over, Export JSON.
- One undo history with the rest of the app (asked for by the user, 2026-12-24). Each Maths stroke is a step in it, limit 40 steps like other edits. Undo and redo open the tab where the step shows. In Maths, Done is undone together with the stroke before it. Undo in Maths stops before removing the model itself. When Done makes a new project, the Maths strokes go along. Like all undo in the app, it is gone after a reload or on opening another project.
- `js/warp.js` changes the numbers, `js/rough.js` (in a worker) makes the quick skin, `js/mathsmode.js` is the mode. Tests: group `mathsmode`.
- Joints, paint, layers, feathers and `fine` boxes already come along (planned for step 4). Smaller separate parts ride whole with the spot they are attached to; grab one directly to move it alone.
- A long capsule or tube grabbed in its middle gets a new point there, so it bends.
- Both sides always change together. No one-sided edits yet.
- Unbuilt changes are saved with the character as a draft (`pop.draft`).
- Done replaces a model that is as it was built, in one undo step. If it was sculpted or painted, that project is left alone and the new model gets its own project.
- Models built before this version count as worked on, so Done gives them a new project.
- Saved poses and the dog-body joint positions are not refitted after a change.
- Known: the `dog` test group already fails on main without this work ("Cannot read properties of null (reading 'root')", tests/dog.mjs line 19).

## Proposed, not yet confirmed
- Today's Sculpt mode does not change.
- Maths comes first, then Sculpt. Going back to the maths after sculpting makes a new copy; the sculpted one is left untouched. Carrying sculpting over to a rebuilt shape is a later idea.
- The recipe can be exported as JSON at any time. Once edited by hand, that JSON is the master copy: rerunning a tools/examples script would erase the edits.

## What has to be handled
- Speed (headless, 2 cores, Node): full builds took 8.6 s frog, 8 s macaw, 24 s dalmatian, 38 s dolphin, 59 s dalmatian-open. At 4x coarser, without paint, `fine`, pose shapes or poses: 0.4 to 2.7 s. So the shapes move live, a rough skin follows on release, and the full build runs on Done. Not measured on the iPhone.
- Joints, paint shapes, `fine` boxes, pose shapes and `match` solids have their own positions. A brush must move them with the shapes around them, as the horse's warps do (horse repo, docs/horse-types-plan.md section 3). Poses may need refitting.
- Ellipsoids and boxes can now have a `turn` in degrees (done), with a handle and sliders in the app.
- Mirrored shapes change on both sides.
- Each stroke is one undo step.
- The recipe is already kept with a character for the pop-in (`pop.json`); models built before that need building again once.

## Proposed order
1. Turned ellipsoids and boxes in the format.
2. Maths mode: see-through shapes, Grab, rough skin, Done, undo, JSON export. Try on the frog (39 shapes).
3. Inflate, Clay, Smooth, and handles.
4. Bigger characters: joints, paint and pose shapes come along. Try on the Dalmatian.
