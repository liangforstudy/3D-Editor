# On two feet

He gets up out of a heap and stands on blue's two legs, with yellow straight above him. In Dog-Dog test V2 it is the **On two feet** button. The story and the numbers: [LOG.md](../LOG.md#13-from-a-heap-onto-two-feet).

**Who is in charge when**

1. The **getting-up brain** (`getting-up/twofeet.bin`) moves both dogs out of the heap.
2. Once blue's waist is above 0.7 m and upright, and yellow is straight above him, the **catching brain** (`standing/catching.bin`) takes over blue. Yellow just holds himself still.
3. Close to balance, a **reflex** (a balance formula, LQR, not learned) blends in and holds blue still. It lets go when he is knocked too far, and comes back once he is nearly steady.
4. If he falls (waist below 0.5 m), it goes back to step 1.

**Files**

- `standing/`: `two.c` trained the catching brain. `stances.py` works out the 17 stances of the reflex and writes `stances.bin`. `pack.py` packs a brain for the page.
- `getting-up/`: `join.c` trains the getting-up brain with the other two parts in place. `getup.bin` is the brain it started from, `copies/` are snapshots of the last practice, `practice.txt` its numbers. `push.py` measures what yellow's legs do when they touch the floor. `strip.py` makes the pictures; it needs renderer files that are not here.
- `bend/`: the copy **Bends his knee**. `bend.c` is `join.c` with that rule and the spring, `bend.bin` the brain in the page, `copies/` and `practice.txt` from its practice, `touch.py` finds and draws the moments a yellow foot lands. It started from `getting-up/twofeet.bin`.
- `push/`: the copy **Bends and pushes**. `push.c` is `bend.c` with slower muscles for blue and the back (`EB`), for yellow's legs while one is on the floor (`EK`), and a spring that counts every touch (`AR=0`). `push.bin` is the brain in the page, `halfway.bin` the one between the two practices, `why.py` measures who lifts the foot, `pick.py` draws typical tries. `push.c` also has the ideas that didn't help (`HH`, `HB`, `RMP`), off unless you set them.
- `flat/`: the copy **Flat paws**, a catching brain that keeps his paws flat and feels his ankles.
- `m.xml` is the same body as Round A.

**To run it:** put `join.c`, `mk.sh`, the brains, `m.xml` and `stances.bin` in one folder, with `catching.bin` renamed to `start.bin`, and `libmujoco.so` (4.2.0) beside them. The path in `mk.sh` is from the workspace it was made in.

```
sh mk.sh join join
ONLY=1 ./join test 1 twofeet.bin 200 77                    # 200 fresh heaps
KTOP=1 SC=.1 LEVEL=1 ./join 3600 6 e getup.bin             # more practice, from getup.bin

sh mk.sh bend bend
export SPR=1 B1=1.2 B2=1.9 N1=5 N2=18                      # the spring: bent, deepest, and for how many steps
ONLY=1 ./bend test 1 bend.bin 200 333
SPR=1 B1=.9 B2=1.4 N1=4 N2=14 KTOP=1 SC=.1 LEVEL=1 FREE=20 ./bend 1500 12 y twofeet.bin   # how it practised

sh mk.sh push push
export SPR=1 B1=1.2 B2=1.9 N1=5 N2=22 EB=.86 EK=.65 AR=0
ONLY=1 ./push test 1 push.bin 200 5555
AR=3 LV=15 VP=2 FP=.5 WP=110 KTOP=1 SC=.1 LEVEL=1 FREE=22 ./push 2100 31 x bend.bin       # first practice, stopped after 17 minutes
LV=15 VP=2 FP=.5 WP=160 KTOP=1 SC=.15 LEVEL=1 FREE=22 ./push 1140 41 v halfway.bin        # second practice
```

- `steady/`: the copy **Own balance**: standing still, and walking by his own muscles.
