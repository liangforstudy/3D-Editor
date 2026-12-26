# Plan: stroke recording, pop-in replay and video

Written 2026-12-23. Expands [ROADMAP](../ROADMAP.md) section 8.

Status: steps 1 and 1b are built and merged into `main` for the live app (2026-12-23). Steps 2 to 5 are not started. Before starting step 2, merge `main` into `recording`: it is now behind.

## Where the work happens
- Branch `recording`. Test version: https://liangforstudy.github.io/3D-Editor/recording/ (a `recording/` folder on `main`).
- To update it: change the branch, run the tests, then `node tools/make-copy.mjs recording <checkout of main>` and push `main`. Never edit the folder by hand.
- The test version has its own gallery. Every storage name must go through `key()` in js/site.js, or it would touch the user's real projects. make-copy stops if one doesn't.
- `main` moves often (other sessions): merge it into `recording` before publishing.

## Decided by the user
- Accuracy wins: a replay must end every stroke on the real sculpt.
- A mode that shows the drawn stroke paths, which smoothly blend into the accurate version after each stroke ends.
- Undone strokes are recorded as well.
- Pop-in can be replayed after building, scrubbed, and made into a video in the app.
- Camera paths come later, but the design must leave room for them.

## One idea behind it all
One player with one time bar. Pop-in and strokes are clips on it. Each clip can draw itself at any time `t`, so play, scrub and video export all use the same code. The view camera is separate from the clips, so camera paths plug in later.

## Step 1: Pop-in replay and scrub (built 2026-12-23)
As built: Settings > Pop-in, or Pop-in beside a character's name in Objects. Default length 4 s, 2 to 20 s. Not yet checked on the iPhone.

The plan was:
- `js/popin.js` runs off the real clock now. Change it to `at(t)`, which sets every shape's size for time `t`.
- Keep the maths recipe with the character in the project (40 to 485 KB for the examples). Without it there is nothing to replay. Models built earlier need building again once.
- New `js/player.js`: Play/Pause, previous/next shape, time bar, Length (now about 3.2 s for every example), Loop, Close. 44px targets, 16px inputs.
- While open, hide the real objects and block editing; orbit and zoom still work. Closing restores everything. Nothing is an undo step.
- The end currently swaps shapes for the finished mesh in one frame. Add a short blend.
- If the model was sculpted since, the pop-in ends on the model as it is now. Rebuilding the first version takes seconds, so ending on that waits for step 4, when strokes continue from there.

## Step 1b: Branching pop-in (built 2026-12-23)
Decided by the user: three start points, Bottom, Belly and Head, and all three branch. They approved the plan below. The order is worked out in js/grow.js. Not yet checked on the iPhone.

As built:
- Saved per character, with the project. A "Start from" row in the player: Bottom, Belly, Head, Original (recipe order). Changing it replays.
- Default Belly for new characters, also used by the pop-in right after a build.
- Each shape pops after the touching shape it grew from, and springs from the spot where they touch, not its own centre. Several branches grow at once; total length is unchanged.
- Bottom starts at both feet.
- Follow touching shapes, not bones: dalmatian.json has no joints.
- Shapes that touch nothing pop right after their nearest neighbour. Found in a rough check (gap under 0.5% of height): macaw-v2 2, frog a group of 3, dolphin 26; macaw, dalmatian and dalmatian-open none.
- Feathers grow from their root, on the nearest solid shape. A shape rides on the one it grew from while that one is still springing.
- Later, not built: tap any shape to start from it.

The order must stay a pure function of recipe, start point and length, so scrubbing and video still match. Previous/next shape and the shape count must follow the new order.

## Step 2: Video of the pop-in
- Render frame by frame from the player, not a live screen recording, so a slow phone gives a slower export and never a jerky video.
- WebCodecs H.264 into MP4. Mediabunny (MPL-2.0, used unmodified) loaded from jsDelivr only when exporting; if it can't load, say so in the page and carry on.
- Options: 9:16, 1:1, 16:9; 1080p; 30 or 60 fps; background colour; grid on/off; slow turntable. Progress bar and Cancel. iPhone share sheet at the end.
- Render at the video's size, not the screen's, then restore.
- Check on the real iPhone before calling it done.

## Step 3: Record strokes
- Per stroke: tool, size, strength, pressure, colour, layer, mirror, invert, Add detail, object, camera, screen size, timed finger points, and the 3D points where the brush touched the surface.
- Also keep the exact result of each stroke (moved points and changed triangles). This is what makes accuracy certain, on any device.
- Checkpoint: a full copy of the mesh every 20 strokes, after undo, and after any non-stroke edit (Subdivide, Mirror X, import, layers). The live mesh is tidied the same way at that moment.
- Undone strokes stay in the recording. Undo and Redo are saved as their own events on the time bar, in the order they happened. An undone stroke keeps its path and exact result like any other, so it takes the same space.
- Undo of a non-stroke edit is an event too.
- A cancelled stroke (a second finger landing to pinch) is not recorded: it was never finished.
- Write to its own IndexedDB store as you go, compressed, not held in memory (iOS kills heavy tabs). Autosave stays fast.
- Record on/off, size shown, Delete recording. Include in .3dproj files as an option.

## Step 4: Replay strokes
- The brush runs again so the clay moves as it did, then blends to the saved exact result at the end of each stroke (about 0.2 s). If they already match, the blend is invisible.
- Replay uses its own hidden camera and the recorded screen size, so orbiting while watching can't change the result. The engine reads `innerWidth`, `innerHeight` and the view camera directly today; pass these in.
- Scrub: jump to the nearest checkpoint, apply exact results up to that stroke, then show the part-stroke.
- Undo plays as the stroke smoothly reversing (about 0.3 s) and ends on the exact earlier shape; Redo plays it forward again.
- Undone strokes switch, on by default: off skips strokes that were undone and never redone, along with their undos, for a clean video. It only changes playback, never deletes anything. Both ways end on the same final sculpt.
- Undone strokes get their own colour of mark on the time bar.
- Speed 1x to 32x, Skip pauses.
- Sculpting after rewinding starts a new take; the old one is kept.

### Show strokes mode
- Off / Current / All.
- A ribbon follows the brush on the surface, as wide as the brush, coloured by tool; paint uses its own colour. Mirror draws both.
- Current: when the stroke ends the ribbon sinks and fades into the sculpt during the same blend.
- All: finished ribbons stay as faint lines, to see how the whole model was drawn. Later strokes move the surface, so old ribbons are pinned to it.
- An undone stroke's ribbon lifts back off and fades as it reverses. In All, undone strokes show as dashed lines.
- Works while scrubbing and in videos.

## Step 5: Video of strokes, or pop-in then strokes, using step 2.

## Later: camera paths
Save the current view as a key on the time bar, smooth curve between keys, optional look-at-model. The path moves only the view camera, so it works for pop-in, strokes and video.

## Test results behind this (desktop Chrome, headless, real engine)
- 140 mixed strokes, 20k to 128k triangles: finger paths 82 KB in total; undo-style exact data 31 MB (about 224 KB a stroke, before and after). Only "after" is needed, so expect roughly half, before compression.
- Replaying all 140 from the start: identical, point for point.
- Starting from a plain saved copy partway: 55 of 140 strokes came out different, because the engine's internal order of free slots was lost.
- With the checkpoint rule above: 8 of 8 sections identical, including 7 that ended in undos.
- Replay cost about 101 ms a stroke; loading a checkpoint about 133 ms at mid size.
- Not tested: iPhone, or recording on one device and replaying on another. The saved exact results cover both.

## Tests to add
Pop-in at time t is the same however you got there; closing the player leaves mesh, undo and view unchanged; replay equals live after every stroke, undo and redo, with mirror, layers and object switching; the final mesh is the same with undone strokes on or off; scrubbing back and forth lands on the same mesh; export has the right frame count and size.
