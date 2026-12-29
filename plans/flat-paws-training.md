# Flat paws on two feet: notes for whoever trains him

For **On two feet** and **Up on one knee** on the [getting-up page](https://liangforstudy.github.io/3D-Editor/experiments/getting-up/). The user spotted it (2026-12-29): the balls under his paws let him stand on the side of a foot, and it counts as standing. **Done 2026-12-29** with ideas 1 and 2, no new body: flat 18% to 50% on two feet, 45% to 55% after the knee. Results and what is left: [LOG.md](../experiments/training/LOG.md#18-flat-paws-on-two-feet). Small hops are not solved. The numbers below are from before.

## What was measured
`node experiments/training/two-feet/standing/edges.mjs` (about a minute, no training tools needed). 25 heaps each, idle off, every blue paw that carries weight:

| | On two feet | Up on one knee |
|---|---|---|
| 4 balls down (flat) | 18% | 45% |
| only the 2 balls along one side | 40% | 33% |
| only the 2 toe balls / 2 back balls | 7% / 2% | 6% / 1% |
| 1 ball down | 26% | 11% |
| sideways tilt, middle / worst tenth | 14° / 36° | 3° / 33° |

## Why
- **Contact:** a paw touches the floor with 4 balls of 3.5 cm (`getting-up/body-round-a.xml`). A ball grips the same at any tilt. The capsule for the toes touches nothing (`contype="0"`).
- **Points:** "paw down", steps and sliding use the lowest ball (`where` in `join.c` and `two.c`). Flat paws earn a small bonus (`flat`, `hold`), but standing on an edge has no cost of its own.
- **Feeling:** each paw has two touch sensors, back and front. No left or right, and the ankle's sideways angle isn't among his inputs.
- **Muscle:** the sideways ankle is only a spring (stiffness 15). No actuator.

That tipping also causes the wobbling is likely, not proved.

## Ideas, cheapest first (not confirmed with the user)
1. Same body, a cost for a loaded paw with only one side down. The ankle can't be steered, so this may not be enough.
2. Also give him the ankle angle and speed as inputs.
3. Also touch sensors for left and right, and a weak ankle muscle.

## What the user has asked for
- A foot that hops costs points whichever of the four directions it hops in, not only hops from one foot to the other.

## Watch out
- `body-round-a.xml` is shared with Round A, Crab, Slow and Calmer. Make a new file for a changed body, or their brains break.
- `getting-up/sim.js` counts on 22 sensor numbers per dog, 48 inputs per moment, and the first 20 muscles in their order. Add new ones at the end and change `feel`, `FR` and `net` with them.
- A changed body also needs new stances (`stances.py`) and a new knee movement, because both balance formulas were worked out for this one.
- The hand-written idle (`idle-two.js`) hides the result: turn off **Idle once he is up** to judge the brains. It finds joints by name, so an ankle muscle doesn't disturb it.
- The walk on two feet is being written in the same page (roadmap section 27). Fetch first, and keep the changes to `sim.js` small.
