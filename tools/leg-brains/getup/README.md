# Getting up

Both dogs learn together, each moving his own legs, fully cooperating. Blue wants to stand, yellow helps with his weight. Nothing lifts them.

- `body.py` makes `body.xml`: full-size paws, a back that bends over four joints (at most about 28 degrees each), soft tails, and touch on hips, belly, thighs and shins.
- `train.c`: `./g seconds seed name` trains (OpenMP, 2 cores), `./g test 1 brain.bin 200 seed` tests on fresh heaps, `NOISE=1` adds the wriggling he does while learning.
- `copies/`: brains from the first try on. `c-` was saved every 10 seconds, `b-` every minute (a separate run). 386 inputs, 160, 96, 10 outputs, then the 10 wriggle sizes.
- `strip.py`, `skin.py`, `draw.py` draw the strips. Paths point at the workspace they were made in.
