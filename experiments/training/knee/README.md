# Up on one knee

From four legs onto one knee, then a push with the legs onto two feet, with the back held still. In Dog-Dog test V2 it is the **Up on one knee** button. The story and the numbers: [LOG.md](../LOG.md#14-up-on-one-knee).

**Who is in charge when**

1. **Calmer** gets him out of the heap onto four legs, at half strength.
2. **The movement** (4.3 seconds, full strength): one paw forward, the other knee down, body upright, push. A balance formula knows for every moment how he sways and what his own muscles must do about it (time-varying LQR, worked out, not learned). A small brain adds corrections it learned by practice.
3. **The catching brain and the standing formula** from [two-feet/](../two-feet/README.md) keep him standing. The small brain helps for the first two seconds.

Off course or fallen: back to Calmer. Nothing holds or lifts him.

**Files, in the order they were used**

- `ref.py` draws the guide, frame by frame, and writes `ref.q` (kept here as `ref-drawn.q`). `force.py` works out how hard each muscle must push to carry him through it.
- `knee.c` is the trainer. `AS` is the soft hand that keeps him from tipping during practice. It never lifts, and fades to nothing.
- `tv.py` works out the balance formula for a whole movement. `ilqr.py` refines a good run while the soft hand fades. `zero.py` takes the last bit away.
- `land.py` refines the end of the push until he lands where the standing formula can hold him. `land2.py` does the same with the back held still. `settle.py` is an attempt that didn't work; `land.py` uses two functions from it.
- `smooth.py` makes the push calmer, `job.sh` runs it with different settings, and `rank.py` tests every version on random starts. `WA` in `knee.c` takes points off for jerking.
- `first-version/` is the first version in the page: its movement, formula, brain and practice numbers.
- `movement.npz` is the finished movement. `dump.py` writes it with its formula as `base.bin`, which the last practice builds on. `knee-brain.bin` is the brain in the page, `practice.txt` the numbers of its practice. It is the average of the last 19 brains saved in it.
- `pack.py` packs `base.bin` and the brain into `knee.json` for the page.
- `stands.q`: 599 ways Calmer leaves him standing, where the tries start. `m.xml` is the same body as Round A.

The scripts are as they were used: the folder paths in `mk.sh`, `ref.py`, `force.py` and `pack.py` are from the workspace they were made in. `stances.bin` and `catching.bin` (as `start.bin`) come from `../two-feet/standing/`.

```
python3 dump.py movement.npz 2                   # the movement and its formula
sh mk.sh
WG=0 ./knee test 1 none 300 77                   # the formula alone, 300 fresh tries
./knee test 1 knee-brain.bin 300 77              # with the brain
WA=.15 WK=6 FROM=.4 ./knee 1600 32 u knee-brain.bin    # more practice
```
