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
- `bend/`: the copy in which yellow bends his knee and pushes. `bend.c` is `join.c` with that rule and the spring, `bend.bin` the brain in the page, `copies/` and `practice.txt` from its practice, `touch.py` finds and draws the moments a yellow foot lands. It started from `getting-up/twofeet.bin`.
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
```
