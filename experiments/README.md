# Experiments

https://liangforstudy.github.io/3D-Editor/experiments/

Pages of their own, not part of the app. For now: the legs of the Reverse catdog (two Dalmatians joined at the waist), moved by small trained brains.

- `getting-up/`: he gets up out of a heap. **Four legs** (belly down, half strength), **Bow** (one bum up, the other dog flat) and **Backwards** (his first alt attempt, on three legs).
- `leg-brains/`: the first test page, with scenes, moods and tumbling. In it he can't get up by himself; an unseen hand lifts him.
- `shared/`: what both pages use. The physics is MuJoCo 4.2.0 (Google DeepMind, Apache-2.0; `mujoco.js` has a small change, noted at its top). The skin comes from `examples/reverse-catdog.json`.
- `training/`: the training code, and brains saved from the first try on. Start with its README. Work goes on in the branch `leg-brains`, folder `tools/leg-brains/`.

`getting-up/copies-*.json` are the brains from `training/`, rounded and packed as text.
