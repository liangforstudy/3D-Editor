# Own balance

The copy **Own balance** under **Up on one knee**. Story and numbers: [LOG.md](../../LOG.md#21-own-balance-standing-still-and-walking-by-his-own-muscles).

- `rec.mjs` records arrivals on two feet from the page's own physics (`norm.bin`, `mix.bin`, too big to keep here). It needs a copy of `sim.js` that also gives out `dbg:()=>({soft,order,hist,T,clock})`.
- `stand.c` trains standing still, `stand.bin` is the brain in the page. `./stand dump 1 stand.bin steady.bin 900` writes steady states for the walk to start from.
- `walk.c` trains walking, `walk.bin` is the brain in the page, `guide.txt` the stepping pattern. `./walk search 5 550` looks for a pattern, `./walk try 1 walk.bin` tests four speeds.
- `practice-stand.txt`, `practice-walk.txt`: the numbers of every practice, the failed ones too. In `w3`, `w4` and before, one unused input held junk during tests; fixed since.
- `pack.py` packs both brains for the page (`getting-up/steady.json`). `measure.mjs` compares the copies in the page's own code. The paths in both are from the workspace they were made in.

It also needs `m.xml`, `stances.bin` and `catching.bin` from `../standing/`, and `libmujoco.so` (4.2.0).

```
sh mk.sh stand; ./stand 2700 7 s1
sh mk.sh walk; HOP=4 VM=.36 AS=.15 WSL=5 WST=10 VCAP=.4 WM=.4 ./walk 1300 26 w8 before.bin before-v.bin      # the last practice
```
