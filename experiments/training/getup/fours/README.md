# Getting up onto four legs

Belly down, all four paws flat, at half strength (`POWER`, 0.5 by default). Same training as the folder above, from zero, with these changes:

- `mk.py` makes `m.xml`: each ankle also tips sideways, on a spring, no muscle.
- `g.c`: the reward counts how high BOTH hips are. Counting only the waist got him stuck with one bum up and the other dog flat.
- `copies/h-NNN.bin`: NNN x 15 seconds of training. `poses/fours.bin` is the last one (58).
- `poses/bow-and-flop.bin`: the stuck brain. The user loves its poses (bum up while the other lies flat; both stretched out flat). Keep it.
- Test without the wriggle (`NOISE=0`): with it a paw lifts for a moment now and then and the strict count restarts, though he stays up. `chk.py` checks height, belly and paws instead.
