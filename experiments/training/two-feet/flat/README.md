# Flat paws

The copy **Flat paws** under **On two feet** and **Up on one knee**. Story and numbers: [LOG.md](../../LOG.md#18-flat-paws-on-two-feet).

- `flat.c`: the trainer, made from `../standing/two.c`. New: "flat" means all four balls within 4 mm, a tipped paw costs points, small hops cost points from the start, he feels his ankles (4 more inputs, 393), and most tries start from a real handover.
- `flat.bin`: the brain in the page (in `getting-up/two-feet.json` as `flat`). `fewer-hops.bin`: the third practice. Fewer hops, but less flat and more falls, so not used.
- `practice-1.txt` to `-3.txt`: the numbers. Practice 1 ran before the ankle sense and before complete handovers.
- `measure.mjs`: the longer measurement, split by who is in charge. It also recorded the handovers. It ran in a scratch folder against a copy of `sim.js` that also gave out his memory (`mind`) and how much the formula holds him (`S.g`), so fix the paths and add those before using it.

**To run it again:** put `flat.c`, `mk.sh`, `m.xml`, `libmujoco.so` (4.2.0) and `stances.bin` with only the first 15 stances in one folder, with a folder `copies/`. `handovers.bin` (too big to keep here) holds 1376 doubles for each: positions, speeds, 13 remembered moments for both dogs, orders, softened orders, and the formula's `g`, `hold` and `V`. A brain with 389 inputs needs four columns of zeros added to its first layer.

```
PH=1 HARD=.3 ./flat test 1 flat.bin 500 99
CE=1 CT=1 WS=2 LSM=-1.1 PH=.8 SC=.3 SMIN=.3 ./flat 1750 3 s2 start.bin      # practice 2, the one that counts
```
