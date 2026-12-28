# Leg brains

A physics simulation of the Reverse catdog's legs, with small brains that learned to move them. **What was tried, with numbers and pictures: [LOG.md](LOG.md).** **To try it with your own model: [your-own-model](your-own-model/README.md).**

**The test page is `../leg-brains/`**, and getting up is `../getting-up/`. `sim.js` is the body and mind (moods, patience, stamina, tails, friendly poses), `page.js` the drawing and the controls.

- `body.py` makes the physics body (`body.xml`) from `examples/reverse-catdog.json`: real joint positions, guessed thickness.
- `train.c` trains the standing brain (PPO, one processor core) with MuJoCo 4.2.0: `./t 0 seconds seed start.bin out.bin`. Test one with `./t 0 0 0 brain.bin x seed difficulty`. Its tumbling mode (1) never learned to tumble; `tumble.py` does that instead, by trial and error on a rhythm tied to how far he has turned.
- `poses.py`, `poses-search*.py`: turn his saved poses into muscle targets that stay up. Paths in them point at the workspace they were made in.
- `skin.mjs` packs his real skin for the page.
- `brains/`: float32 lists. For each of 3 layers the weights, then the offsets. 160 inputs, 96, 64, 10 outputs ("knows-up" has 166 inputs). The `-1` brains belong to the first body, without tail muscles.

MuJoCo is Google DeepMind's, Apache-2.0. `../shared/mujoco.js` has a small change, noted at its top.

`getup/` is learning to get up backwards, `getup/fours/` getting up onto four legs, and the bow. `getup/floor/` is practice on different floors. `two-feet/` is getting up onto two feet and staying there. `knee/` is getting up over one knee.
