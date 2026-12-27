# Teach your own model to get up

For anyone. You give it a list of bones, it practises getting up by itself, and you watch it in your browser. The example is a small four-legged dog.

**What you need:** a computer with [Python](https://www.python.org/downloads/) (a recent version 3), and about half an hour. No graphics card. Then, in a terminal, in this folder:

```
pip install mujoco numpy
```

(MuJoCo is the physics engine. It works out weight, contact and movement.)

**What has been tested:** the four-legged example, on Linux. A three-legged version (one front leg in the middle) ran without errors, but after 18 minutes he had only learned to sit on his back legs. So another body will run, but expect to adjust the points and the joints. Windows and Mac haven't been tried.

## 1. Try the example first

```
python make_body.py
python train.py 25
```

`train.py 25` means 25 minutes of practice. Once a minute it saves a brain in `brains/` and prints how often he gets up from 100 random drops. On a two-core computer it went like this:

| Practice | Gets up |
|---|---|
| first try | 1% |
| 12 minutes | 1% |
| 13 minutes | 20% |
| 16 minutes | 80% |
| 23 minutes | 98% |

Nothing seems to happen for a long time, then it clicks. That is normal.

**Watch him:** the page needs the whole repository, because it uses `experiments/shared`. In the top folder of the repository, run `python -m http.server`, then open <http://localhost:8000/experiments/training/your-own-model/watch.html>. The slider goes through the saved brains.

## 2. Put in your own model

Edit `creature.json`. It is a stick figure of your model: one line for each bone.

```json
{"name": "front shin", "parent": "front thigh", "mirror": true,
 "from": [0.22, 0.12, 0.26], "to": [0.26, 0.12, 0.04], "thick": 0.03, "foot": true,
 "joints": [{"turns": "y", "min": -90, "max": 60, "strength": 50}]}
```

| Word | What it means |
|---|---|
| `from`, `to` | where the bone starts and ends, in metres: **forwards, left, up**. The floor is at 0. |
| `parent` | the bone it hangs on. Exactly one bone has none: the body. A parent goes above its children in the list. |
| `mirror` | makes a left and a right one. Write the left one (the second number above 0). |
| `thick` | how fat the bone is, measured from its middle |
| `joints` | how it can turn where it starts. `y` swings it forwards and back, `x` sideways, `z` twists it. `min` and `max` are in degrees, and 0 is the pose you wrote down. A bone without joints is stiff. |
| `strength` | how hard the joint can push, in newton metres |
| `foot` | he can feel the floor with the end of this bone |
| `limp` | hangs on a soft spring, and the brain can't move it. Good for tails and ears. |
| `weight` | of the whole creature, in kilograms |
| `grip` | optional: how much everything grips. 1 is a dry floor, 0.25 slippery tiles. |

**Where do the numbers come from?** Read the positions of the bones off your model in the program you made it in.
- **3D Editor:** the recipe (the `.json` file) has a list called `joints`, and each one has `at: [left, up, forwards]`. Here the order is forwards, left, up.
- **Blender:** select a bone in Edit Mode and look at Head and Tail in the side panel (press N). If your model faces the usual way (towards minus Y), forwards is minus Y, left is X, and up is Z.

**Tips**
- Write down a pose he can stand in, with the feet at about 0 and the knees a little bent. That pose is what he learns to get back to.
- For a first go, leave out fingers, toes, jaws and ears. Fewer joints learn faster.
- Strength: the example weighs 20 kg and has 50 to 60. For another weight or size, try 50 x (weight / 20) x (leg length / 0.45). Too weak and he never gets up; too strong and he jumps.

Then run `python make_body.py`. It says what it made, and warns you if his feet are off the floor. You have a new body now, so old brains don't fit: practise from zero.

## 3. Choose what earns points

`points.py` is the file to play with. He tries things at random, and does more of whatever earns points. He doesn't know what you *meant*.

The ones that taught us something:
- **Pay for the small steps.** At first the example only earned points when he was high *and* the right way up. Rolling over earned nothing, so he stayed on his back. Now rolling over earns a little by itself.
- **He takes the easy way out.** Our two joined dogs got points for the height of their middle, so one put his bum up and the other stayed flat. Points for the *lower* of the two fixed it.
- **Small costs keep him calm:** a little off for sudden movements and for wandering about.

`made_it` in the same file says when a try counts as a success.

## 4. Practise

```
python train.py 25                    from zero (this replaces what is in brains/)
python train.py 10 brains/024.npz     10 more minutes, from that brain
python train.py test                  test every saved brain again
```

At the top of `train.py`:
- `SENSE_UP`: can he feel which way is up? On is easier.
- `HIDDEN`: the size of his brain. `MANY`: how many practise side by side.

The program also drops some of them halfway through a fall, so he learns the easy end first. The example was much slower to start without it.

## 5. When it doesn't work

| What you see | Try |
|---|---|
| Still 0% after 20 minutes | Watch him first. If he does something clever but wrong, change the points. If he does very little, give points for a smaller step. |
| He sits down and stays there | He has found a cheap answer. Give more points for height, or fewer for the easy pose. This is where our three-legged test got stuck. |
| He is up, but the score is low | `made_it` may be too strict. Compare the score with what you see. |
| He shakes or jumps | less `strength`, or a bigger cost for `jerk` |
| He folds up too far | smaller `min` and `max` |
| He slides about | more `grip`, or a bigger cost for `speed` |
| The score goes up and down | normal. Keep the best brain, not the last one. |

## 6. Put it on your own page

Copy `watch.html`, `body.xml` and `brains/page.json` to your site, plus `mujoco.js` and `mujoco.wasm` from [`../../shared`](../../shared). Change the line that starts with `const SHARED` in `watch.html` to where you put those two. It draws the stick figure. To put your real model's skin on it, see `stage()` in [`../../getting-up/page.js`](../../getting-up/page.js), where each bone of the skin follows its piece of the physics body.

## How this differs from the two dogs

The joined Dalmatians were trained with other programs, in the folder above. They are written in C and made for that one body. This kit is a simpler version of the same method, in plain Python, for any body with **one** brain. What happened with the dogs, mistakes included, is in [LOG.md](../LOG.md).

MuJoCo is Google DeepMind's, under the Apache 2.0 licence.
