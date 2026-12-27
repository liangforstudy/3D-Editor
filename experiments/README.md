# Experiments

https://liangforstudy.github.io/3D-Editor/experiments/

Pages of their own, not part of the app. `index.html` is the list, with a picture for each.

**Editing the list from the browser:** open https://liangforstudy.github.io/3D-Editor/experiments/#edit (`edit.js`, the same idea as the homepage's `#edit`). It needs a GitHub token with Contents: Read and write on this repo, and uses the homepage's token if that one can write here. Saving is one commit to `main`; new pictures go in `pictures/`.

**Editing `index.html` by hand (or as Claude):** fetch first, since the list may have been changed in the browser. Keep the two `CARDS` marker lines and the markup between them as it is; the editor rewrites that part.

**Moving thumbnail on Cat and dog** (`preview.js`): with a mouse, the line between them follows it from anywhere on the page, from two dogs on the left to two cats on the right, in eleven frames; without one, it shows a random one of nine stills. The frames are in `cat-dog/`, one folder for each pose: keyframes 1, 15, 24, 31, 37, 41, 45, 52, 59, 67 and 81 of the sprite strip, which is the page's slider at (keyframe - 41) x 2.05, with both ends pushed to 100.

The first three keep their own folders and addresses, and are only linked from here: [`../cat-dog/`](../cat-dog/), [`../spirit-paws-extras/`](../spirit-paws-extras/) and [`../portal/`](../portal/). Their pictures (`cat-dog.jpg`, `spirit-paws.jpg`, `portal.jpg`) are screenshots of those pages.

The other two are the legs of the Reverse catdog (two Dalmatians joined at the waist), moved by small trained brains:

- `getting-up/` (**Dog-Dog test V2**): he gets up out of a heap, with the brains saved along the way. **Four legs** (belly down, half strength), **Bow** (one bum up, the other dog flat), **Backwards** (up on three legs), **On his tail** (his very first attempt) **Different floors** (practised from tiles to carpet, sometimes tips a paw), **Round A** (less sliding: the quick getup), **Round B** (the same with more grip on the pads and the fur), **Crab** (gets up belly up) **Slow** (one pair of legs after the other) **Calmer** (the same, with slower muscles) and **On two feet** (from the heap straight onto one pair of legs; two brains and a balance formula take turns, see `getting-up/two-feet.js` and `training/two-feet/`).
- `attempts/` was Dog-Dog test V3. It is part of V2 now, and the old address leads there.
- **The player** on V2 records every pose: drag the strip to go back, **−1** and **+1** move one pose (hold to keep going), **Live** returns to now. On a keyboard: Space plays and pauses, the left and right arrows (or `,` and `.`) move one pose. One recording covers everything you do on the page. Only the last 5 rounds are kept, the one he is in now included (a round starts at every flag or gap); older ones are thrown away. While you have a start or end set for an animation, nothing is thrown away. Reload the page to start over. Saved poses and animations are not affected. **Sore knees** makes a leg weak for a second when its knee lands hard. Flags on the strip mark changes: white a new heap, blue the same heap, yellow another attempt or practice time. A small gap is where he was dropped again by himself. The code is in `getting-up/sim.js` (`TAPE`, `kept`).
- **Save pose** (or the S key) keeps a pose in your browser. Say whether you like it or don't want it, and tap a part of him to circle it. Each pose and each circle can have a note. **Move joints** puts a dot on every joint: drag one to move it and the leg follows, or tap it and drag a ring (or its slider) to turn it. **All paws flat on the floor** and **Stick this paw to the floor** keep paws down while you move the rest (green dots). The solver is `reach` in `getting-up/sim.js`. The pose as it was is kept next to your version. **Copy for Claude** copies all of it, with the exact numbers. The poses everyone starts with are in `training/poses.json`.
- **Animations** saves a stretch of the recording: **Set start**, **Set end**, **Save** (keys I and O). It is kept exactly, up to 5 minutes, also across several attempts. **Share 3D file** makes a file that **Open 3D file** opens again with every pose; **Make video** is only for watching; **Copy for Claude** copies the poses, 25 a second.
- `leg-brains/` (**Dog-Dog test V1**): the first test page, with scenes, moods and tumbling. In it he can't get up by himself; an unseen hand lifts him.
- `shared/`: what both pages use. The physics is MuJoCo 4.2.0 (Google DeepMind, Apache-2.0; `mujoco.js` has a small change, noted at its top). The skin comes from `examples/reverse-catdog.json`.
- `training/`: the training code, and brains saved from the first try on. **[LOG.md](training/LOG.md) tells the story of every test, with numbers and pictures**; its README explains the files. **[your-own-model](training/your-own-model/README.md) is a guide and a small kit for teaching your own model.** Work goes on in the branch `leg-brains`, folder `tools/leg-brains/`.

`getting-up/copies-*.json` are the brains from `training/`, rounded and packed as text.
