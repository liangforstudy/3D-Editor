# Experiments

https://liangforstudy.github.io/3D-Editor/experiments/

Pages of their own, not part of the app. `index.html` is the list, with a picture for each.

The first three keep their own folders and addresses, and are only linked from here: [`../cat-dog/`](../cat-dog/), [`../spirit-paws-extras/`](../spirit-paws-extras/) and [`../portal/`](../portal/). Their pictures (`cat-dog.jpg`, `spirit-paws.jpg`, `portal.jpg`) are screenshots of those pages.

The other two are the legs of the Reverse catdog (two Dalmatians joined at the waist), moved by small trained brains:

- `getting-up/`: he gets up out of a heap. **Four legs** (belly down, half strength), **Bow** (one bum up, the other dog flat) and **Backwards** (his first alt attempt, on three legs).
- `attempts/`: **Attempt history**, every way he tried to get up, with the brains saved along the way. It runs on the code in `getting-up/`.
- `leg-brains/`: the first test page, with scenes, moods and tumbling. In it he can't get up by himself; an unseen hand lifts him.
- `shared/`: what both pages use. The physics is MuJoCo 4.2.0 (Google DeepMind, Apache-2.0; `mujoco.js` has a small change, noted at its top). The skin comes from `examples/reverse-catdog.json`.
- `training/`: the training code, and brains saved from the first try on. **[LOG.md](training/LOG.md) tells the story of every test, with numbers and pictures**; its README explains the files. Work goes on in the branch `leg-brains`, folder `tools/leg-brains/`.

`getting-up/copies-*.json` are the brains from `training/`, rounded and packed as text.
